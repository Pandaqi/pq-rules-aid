/**
 * The layered engine: a small subset of dagre/ELK. Longest-path ranks, four
 * barycenter sweeps, dummy corridors for long edges, and routes that never run
 * through a node box. It never reads the DOM.
 */
import { getStart } from "../../model/doc";
import type { GraphNode, NodeId } from "../../model/types";
import type {
  GroupBox,
  LayoutContext,
  LayoutEngine,
  LayoutResult,
  NodeBox,
} from "../contract";
import { groupBoxes } from "../groups";
import { round, unionBox } from "../geometry";
import { styleOf } from "../measure";
import { mirrorRank, verticalOffset } from "./direction";
import { componentsOf, findBackEdges, preorderOf, ranksOf } from "./graph";
import { measureItems } from "./items";
import { orderItems } from "./order";
import { buildRoutes } from "./routes";
import { keyOf, type Band, type Item, type Pair } from "./types";

export class LayeredEngine implements LayoutEngine {
  readonly id = "layered";

  layout(doc: Parameters<LayoutEngine["layout"]>[0], context: LayoutContext): LayoutResult {
    const options = context.options;
    const direction = options.direction;
    const horizontal = direction === "right" || direction === "left";
    const nodes = doc.nodes;
    const byId = new Map<NodeId, GraphNode>(nodes.map((node) => [node.id, node]));
    const style = styleOf(options);

    // 1. Unique edges for the graph shape; every edge is still routed.
    const pairs: Pair[] = [];
    const pairByKey = new Map<string, Pair>();
    for (const edge of doc.edges) {
      if (edge.sequence) continue;
      if (!byId.has(edge.from) || !byId.has(edge.to) || edge.from === edge.to) continue;
      const key = keyOf(edge.from, edge.to);
      if (pairByKey.has(key)) continue;
      const pair: Pair = { key, from: edge.from, to: edge.to, back: false };
      pairByKey.set(key, pair);
      pairs.push(pair);
    }

    const start = getStart(doc)?.id;
    const backEdges = findBackEdges(nodes, pairs, start);
    for (const pair of pairs) pair.back = backEdges.has(pair.key);

    const { order: components, componentOf } = componentsOf(nodes, pairs, start);
    const rank = new Map<string, number>();
    const itemOf = new Map<string, Item>();
    const boxes = new Map<NodeId, NodeBox>();
    // Groups are boxes around their members. They do not change the node
    // order, so a grouped chart lays out like the same chart without groups.

    const componentBounds = new Map<number, { x: number; y: number; w: number; h: number }>();
    const rankBands = new Map<number, Map<number, Band>>();
    const pinnedBands = new Map<string, Band>();

    // 2. Measure, rank, and create the dummies.
    components.forEach((component, componentIndex) => {
      const ranks = ranksOf(component, pairs, backEdges);
      for (const id of component) rank.set(id, ranks.get(id) ?? 0);
      const preorder = preorderOf(component, pairs, ranks);
      const { items, rankMap, rankSizes } = measureItems({
        component,
        componentIndex,
        byId,
        pairs,
        ranks,
        preorder,
        options,
        context,
        horizontal,
        itemOf,
      });

      // Ordering: try a few cheap arrangements and keep the one with the
      // shortest edges, the most even spacing and the fewest inversions.
      // Large or grouped charts keep the stable source order. The search is
      // for small game trees, where a few pixels decide whether a turn reads
      // cleanly. It also keeps the line-separation guarantee for big charts.
      orderItems(items, rankMap, pairs, itemOf, options.siblingGap, doc.nodes.length <= 24);

      const sortedRanks = new Map([...rankMap.entries()].sort((a, b) => a[0] - b[0]));

      const rankStart = new Map<number, number>();
      let offset = 0;
      const maxRank = Math.max(0, ...sortedRanks.keys());
      for (let value = 0; value <= maxRank; value++) {
        rankStart.set(value, offset);
        offset += (rankSizes.get(value) ?? options.fontSize) + options.rankGap;
      }

      const bands = new Map<number, Band>();
      for (let value = 0; value <= maxRank; value++) {
        const start = rankStart.get(value) ?? 0;
        const size = rankSizes.get(value) ?? options.fontSize;
        const low = mirrorRank(direction) ? -(start + size) : start;
        const high = mirrorRank(direction) ? -start : start + size;
        bands.set(value, { low, high });
      }
      rankBands.set(componentIndex, bands);

      for (const item of items) {
        const start = rankStart.get(item.rank) ?? 0;
        if (verticalOffset(direction)) {
          const x = item.crossCenter - (item.dummy ? 0 : (item.box as NodeBox).w / 2);
          const height = item.dummy ? item.rankSize : (item.box as NodeBox).h;
          const y = mirrorRank(direction) ? -(start + height) : start;
          if (!item.dummy && item.box) {
            item.box.x = x;
            item.box.y = y;
            boxes.set(item.id, item.box);
          }
        } else {
          const width = item.dummy ? item.rankSize : (item.box as NodeBox).w;
          const x = mirrorRank(direction) ? -(start + width) : start;
          const y = item.crossCenter - (item.dummy ? 0 : (item.box as NodeBox).h / 2);
          if (!item.dummy && item.box) {
            item.box.x = x;
            item.box.y = y;
            boxes.set(item.id, item.box);
          }
        }
      }
    });

    // 3. Stack the disconnected components and honour pinned centers.
    const componentBoxes = new Map<number, NodeBox[]>();
    for (const node of doc.nodes) {
      const box = boxes.get(node.id);
      if (!box) continue;
      const index = componentOf.get(node.id) ?? 0;
      const list = componentBoxes.get(index) ?? [];
      list.push(box);
      componentBoxes.set(index, list);
    }

    const parts: { index: number; bounds: { x: number; y: number; w: number; h: number } }[] = [];
    for (const [index, list] of componentBoxes) {
      const bounds = unionBox(list);
      if (bounds) parts.push({ index, bounds });
    }
    parts.sort((a, b) => a.index - b.index);

    if (horizontal) {
      const tallest = Math.max(0, ...parts.map((part) => part.bounds.h));
      let cursor = 0;
      for (const part of parts) {
        const dx = cursor - part.bounds.x;
        const dy = (tallest - part.bounds.h) / 2 - part.bounds.y;
        for (const box of componentBoxes.get(part.index) ?? []) {
          box.x += dx;
          box.y += dy;
        }
        for (const band of rankBands.get(part.index)?.values() ?? []) {
          band.low += dx;
          band.high += dx;
        }
        cursor += part.bounds.w + options.componentGap;
      }
    } else {
      const widest = Math.max(0, ...parts.map((part) => part.bounds.w));
      let cursor = 0;
      for (const part of parts) {
        const dx = (widest - part.bounds.w) / 2 - part.bounds.x;
        const dy = cursor - part.bounds.y;
        for (const box of componentBoxes.get(part.index) ?? []) {
          box.x += dx;
          box.y += dy;
        }
        for (const band of rankBands.get(part.index)?.values() ?? []) {
          band.low += dy;
          band.high += dy;
        }
        cursor += part.bounds.h + options.componentGap;
      }
    }

    for (const node of doc.nodes) {
      const box = boxes.get(node.id);
      if (!box || !node.pos) continue;
      const width = node.size?.w ?? box.w;
      const height = node.size?.h ?? box.h;
      box.x = node.pos.x - width / 2;
      box.y = node.pos.y - height / 2;
      box.w = width;
      box.h = height;
      box.pinned = true;
      const band = rankBands.get(componentOf.get(node.id) ?? 0)?.get(rank.get(node.id) ?? 0);
      if (band) {
        pinnedBands.set(
          node.id,
          horizontal ? { low: box.x, high: box.x + box.w } : { low: box.y, high: box.y + box.h },
        );
      }
    }

    for (const [index, list] of componentBoxes) {
      const bounds = unionBox(list);
      if (bounds) componentBounds.set(index, bounds);
    }

    const bandFor = (id: string): Band | undefined => {
      const pinned = pinnedBands.get(id);
      if (pinned) return pinned;
      const componentIndex = componentOf.get(id);
      const rankValue = rank.get(id);
      if (componentIndex === undefined || rankValue === undefined) return undefined;
      return rankBands.get(componentIndex)?.get(rankValue);
    };

    // 4. Ports and routes.
    const { routes, routeLabels } = buildRoutes({
      doc,
      options,
      direction,
      boxes,
      rank,
      componentOf,
      componentBounds,
      bandFor,
      byId,
      start,
    });

    const groups: GroupBox[] = groupBoxes(doc, boxes, options.groupPadding, options.fontSize);

    // 5. Bounds: boxes, group boxes, route points and label pills.
    const xs: number[] = [];
    const ys: number[] = [];
    for (const box of boxes.values()) {
      xs.push(box.x, box.x + box.w);
      ys.push(box.y, box.y + box.h);
    }
    for (const group of groups) {
      xs.push(group.x, group.x + group.w);
      ys.push(group.y, group.y + group.h);
    }
    for (const route of routes) {
      for (const point of route.points) {
        xs.push(point.x);
        ys.push(point.y);
      }
    }
    for (const label of routeLabels) {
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
      groups,
      bounds: {
        x: round(bounds.x),
        y: round(bounds.y),
        w: round(bounds.w),
        h: round(bounds.h),
      },
    };
  }
}
