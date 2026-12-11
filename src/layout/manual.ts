/**
 * The manual engine. It uses pinned centers and measured sizes, puts unpinned
 * nodes in a simple grid to the right, and draws straight or orthogonal
 * waypoints. It never ranks and never moves a pin.
 */
import type { GraphEdge, Port } from "../model/types";
import type {
  EdgeRoute,
  LayoutContext,
  LayoutEngine,
  LayoutResult,
  NodeBox,
} from "./contract";
import { groupBoxes } from "./groups";
import {
  type Point,
  centerOf,
  facingSide,
  labelPoint,
  opposite,
  portPoint,
  round,
  selfLoopPoints,
  sideLength,
  spreadOffsets,
  unionBox,
} from "./geometry";
import { measureNode, styleOf } from "./measure";

interface Endpoint {
  edge: GraphEdge;
  edgeIndex: number;
  end: "from" | "to";
  nodeId: string;
  box: NodeBox;
  other: NodeBox;
  side: Port;
  offset: number;
}

function key(edgeIndex: number, end: "from" | "to"): string {
  return `${edgeIndex}|${end}`;
}

class ManualEngine implements LayoutEngine {
  readonly id = "manual";

  layout(doc: Parameters<LayoutEngine["layout"]>[0], context: LayoutContext): LayoutResult {
    const options = context.options;
    const style = styleOf(options);
    const boxes = new Map<string, NodeBox>();

    for (const node of doc.nodes) {
      const measured = measureNode(node, context, options.shapeFor(node));
      measured.box.pinned = !!node.pos;
      boxes.set(node.id, measured.box);
    }

    // Pinned boxes keep their exact centers.
    let pinned: NodeBox[] = [];
    for (const node of doc.nodes) {
      if (!node.pos) continue;
      const box = boxes.get(node.id);
      if (!box) continue;
      box.x = node.pos.x - box.w / 2;
      box.y = node.pos.y - box.h / 2;
      pinned.push(box);
    }

    // Unpinned nodes go into a grid to the right of the pinned bounds.
    const unpinned = doc.nodes.filter((node) => !node.pos);
    if (unpinned.length) {
      const pinnedBounds = unionBox(pinned);
      const startX = pinnedBounds ? pinnedBounds.x + pinnedBounds.w + options.componentGap : 0;
      const startY = pinnedBounds ? pinnedBounds.y : 0;
      let cellWidth = options.minNodeWidth;
      let cellHeight = options.fontSize * options.lineHeight + options.padY * 2;
      for (const node of unpinned) {
        const box = boxes.get(node.id);
        if (!box) continue;
        cellWidth = Math.max(cellWidth, box.w);
        cellHeight = Math.max(cellHeight, box.h);
      }
      const columns = Math.max(1, Math.ceil(Math.sqrt(unpinned.length)));
      unpinned.forEach((node, index) => {
        const box = boxes.get(node.id);
        if (!box) return;
        const column = index % columns;
        const row = Math.floor(index / columns);
        box.x = startX + column * (cellWidth + options.siblingGap);
        box.y = startY + row * (cellHeight + options.rankGap);
        box.pinned = false;
      });
    }

    // Ports: auto follows the direction between the two centers.
    const endpoints: Endpoint[] = [];
    doc.edges.forEach((edge, index) => {
      const from = boxes.get(edge.from);
      const to = boxes.get(edge.to);
      if (!from || !to) return;
      const self = edge.from === edge.to;
      const autoFrom: Port = self ? "right" : facingSide(from, to);
      const autoTo: Port = self ? "right" : opposite(autoFrom);
      const fromSide = edge.ports && edge.ports.from !== "auto" ? edge.ports.from : autoFrom;
      const toSide = edge.ports && edge.ports.to !== "auto" ? edge.ports.to : autoTo;
      endpoints.push({
        edge,
        edgeIndex: index,
        end: "from",
        nodeId: edge.from,
        box: from,
        other: to,
        side: fromSide,
        offset: 0,
      });
      endpoints.push({
        edge,
        edgeIndex: index,
        end: "to",
        nodeId: edge.to,
        box: to,
        other: from,
        side: toSide,
        offset: 0,
      });
    });

    const groups = new Map<string, Endpoint[]>();
    for (const endpoint of endpoints) {
      const groupKey = `${endpoint.nodeId}|${endpoint.side}`;
      const list = groups.get(groupKey) ?? [];
      list.push(endpoint);
      groups.set(groupKey, list);
    }
    for (const list of groups.values()) {
      list.sort((a, b) => {
        const aCenter = centerOf(a.other);
        const bCenter = centerOf(b.other);
        const aValue = a.side === "top" || a.side === "bottom" ? aCenter.x : aCenter.y;
        const bValue = b.side === "top" || b.side === "bottom" ? bCenter.x : bCenter.y;
        return aValue - bValue || a.edgeIndex - b.edgeIndex || a.end.localeCompare(b.end);
      });
      const values = spreadOffsets(list.length, sideLength(list[0].box, list[0].side), options.edgeGap);
      list.forEach((endpoint, index) => {
        endpoint.offset = values[index];
      });
    }

    const routes: EdgeRoute[] = [];
    const labels: { text: string; x: number; y: number; icon: boolean }[] = [];
    const endpointOf = new Map(endpoints.map((endpoint) => [key(endpoint.edgeIndex, endpoint.end), endpoint]));

    doc.edges.forEach((edge, index) => {
      const from = boxes.get(edge.from);
      const to = boxes.get(edge.to);
      if (!from || !to) return;
      const fromEnd = endpointOf.get(key(index, "from"));
      const toEnd = endpointOf.get(key(index, "to"));
      if (!fromEnd || !toEnd) return;
      const fromPoint = portPoint(from, fromEnd.side, fromEnd.offset);
      const toPoint = portPoint(to, toEnd.side, toEnd.offset);
      const self = edge.from === edge.to;
      const points: Point[] = self
        ? selfLoopPoints(from, fromEnd.side, fromPoint, toPoint)
        : [fromPoint, toPoint];
      const route: EdgeRoute = {
        id: edge.id,
        from: edge.from,
        to: edge.to,
        points,
        back: self,
        style: edge.style ?? options.edgeStyle,
      };
      if (edge.icon !== undefined) route.icon = edge.icon;
      if (edge.label) {
        const position = labelPoint(points, edge.labelPos ?? 0.5, options.labelGap);
        route.label = position;
        labels.push({ text: edge.label, x: position.x, y: position.y, icon: !!edge.icon });
      }
      routes.push(route);
    });

    const groupList = groupBoxes(doc, boxes, options.groupPadding, options.fontSize);

    const xs: number[] = [];
    const ys: number[] = [];
    for (const box of boxes.values()) {
      xs.push(box.x, box.x + box.w);
      ys.push(box.y, box.y + box.h);
    }
    for (const group of groupList) {
      xs.push(group.x, group.x + group.w);
      ys.push(group.y, group.y + group.h);
    }
    for (const route of routes) {
      for (const point of route.points) {
        xs.push(point.x);
        ys.push(point.y);
      }
    }
    for (const label of labels) {
      const width =
        context.measure(label.text, { ...style, fontSize: style.fontSize * 0.85 }) +
        18 +
        (label.icon ? 18 : 0);
      const height = style.fontSize * 1.6;
      xs.push(label.x - width / 2, label.x + width / 2);
      ys.push(label.y - height / 2, label.y + height / 2);
    }

    const bounds = xs.length
      ? {
          x: Math.min(...xs) - options.padding,
          y: Math.min(...ys) - options.padding,
          w: Math.max(...xs) - Math.min(...xs) + options.padding * 2,
          h: Math.max(...ys) - Math.min(...ys) + options.padding * 2,
        }
      : { x: 0, y: 0, w: options.padding * 2, h: options.padding * 2 };

    return {
      boxes,
      routes,
      groups: groupList,
      bounds: {
        x: round(bounds.x),
        y: round(bounds.y),
        w: round(bounds.w),
        h: round(bounds.h),
      },
    };
  }
}

export const manualEngine: LayoutEngine = new ManualEngine();

export function layoutManual(
  doc: Parameters<LayoutEngine["layout"]>[0],
  context: LayoutContext,
): LayoutResult {
  return manualEngine.layout(doc, context);
}
