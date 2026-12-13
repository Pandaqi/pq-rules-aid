/**
 * Edge routing. Every forward, long and return edge gets its own lane, so no
 * two routes share a line. The router never reads the DOM.
 */
import type { Direction, GraphDoc, GraphEdge, GraphNode, NodeId } from "../../model/types";
import type { EdgeRoute, LayoutContext, NodeBox } from "../contract";
import { labelPoint, portPoint, type Point } from "../geometry";
import { forwardSide, verticalOffset } from "./direction";
import {
  laneAfter,
  laneBefore,
  routeKey,
  simplifyPoints,
  spreadEndpoints,
} from "./route-helpers";
import { DUMMY_GAP, LANE_SLOTS, LANE_STEP, type Band, type Endpoint } from "./types";

export interface RouteLabel {
  text: string;
  x: number;
  y: number;
  icon: boolean;
}

export interface RouteInput {
  doc: GraphDoc;
  options: LayoutContext["options"];
  direction: Direction;
  boxes: Map<NodeId, NodeBox>;
  rank: Map<string, number>;
  componentOf: Map<string, number>;
  componentBounds: Map<number, { x: number; y: number; w: number; h: number }>;
  bandFor(id: string): Band | undefined;
  byId: Map<NodeId, GraphNode>;
  start: NodeId | undefined;
}

export interface RouteOutput {
  routes: EdgeRoute[];
  routeLabels: RouteLabel[];
}

export function buildRoutes(input: RouteInput): RouteOutput {
  const {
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
  } = input;

  const endpoints: Endpoint[] = [];
  const edgeIndex = new Map<GraphEdge, number>();
  doc.edges.forEach((edge, index) => edgeIndex.set(edge, index));

  for (const edge of doc.edges) {
    const from = boxes.get(edge.from);
    const to = boxes.get(edge.to);
    if (!from || !to) continue;
    const index = edgeIndex.get(edge) ?? 0;
    const fromRank = rank.get(edge.from);
    const toRank = rank.get(edge.to);
    const self = edge.from === edge.to;
    const back = self || (fromRank !== undefined && toRank !== undefined && toRank <= fromRank);
    const long = !back && fromRank !== undefined && toRank !== undefined && toRank - fromRank > 1;
    const backSide = verticalOffset(direction) ? "right" : "bottom";
    const longSide = verticalOffset(direction) ? "left" : "top";
    const fromDefault = back ? backSide : long ? longSide : forwardSide(direction, true);
    const toDefault = back ? backSide : forwardSide(direction, false);
    // Back and long edges use the safe outer side. An explicit port on them
    // could send the route through a rank, so the safe side wins.
    const fromSide =
      back || long
        ? fromDefault
        : edge.ports && edge.ports.from !== "auto"
          ? edge.ports.from
          : fromDefault;
    const toSide =
      back || long
        ? toDefault
        : edge.ports && edge.ports.to !== "auto"
          ? edge.ports.to
          : toDefault;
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
  }

  const offsets = spreadEndpoints(endpoints, options.edgeGap);
  for (const endpoint of endpoints) {
    endpoint.offset = offsets.get(routeKey(endpoint.edgeIndex, endpoint.end)) ?? 0;
  }
  const endpointMap = new Map<string, Endpoint>();
  for (const endpoint of endpoints) {
    endpointMap.set(routeKey(endpoint.edgeIndex, endpoint.end), endpoint);
  }

  const routes: EdgeRoute[] = [];
  const routeLabels: RouteLabel[] = [];
  // Back and long edges get their own lane, and their lane spans only the
  // ranks they touch. This keeps the loop short and stops two lines sharing
  // one path.
  const boxesByRank = new Map<number, NodeBox[]>();
  for (const [id, box] of boxes) {
    const value = rank.get(id);
    if (value === undefined) continue;
    const list = boxesByRank.get(value) ?? [];
    list.push(box);
    boxesByRank.set(value, list);
  }
  const spanOf = (a: number, b: number) => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let value = lo; value <= hi; value++) {
      for (const box of boxesByRank.get(value) ?? []) {
        minX = Math.min(minX, box.x);
        minY = Math.min(minY, box.y);
        maxX = Math.max(maxX, box.x + box.w);
        maxY = Math.max(maxY, box.y + box.h);
      }
    }
    return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
  };
  // Back and long routes share one counter: a single component never puts
  // two outer lanes on the same axis offset, so no two lanes overlap.
  let outerLane = 0;
  let laneStep = 12;
  // Every route that uses a gap takes a separate lane in that gap. Forward,
  // long and return edges share this allocator, so they never share a line.
  const gapSlots = new Map<string, number>();
  const slotFor = (gap: string): number => {
    const value = gapSlots.get(gap) ?? 0;
    gapSlots.set(gap, value + 1);
    return (value % LANE_SLOTS) * LANE_STEP;
  };
  doc.edges.forEach((edge, index) => {
    if (edge.sequence) return;
    const from = boxes.get(edge.from);
    const to = boxes.get(edge.to);
    if (!from || !to) return;
    const fromEnd = endpointMap.get(routeKey(index, "from"));
    const toEnd = endpointMap.get(routeKey(index, "to"));
    if (!fromEnd || !toEnd) return;
    const fromPoint = portPoint(from, fromEnd.side, fromEnd.offset);
    const toPoint = portPoint(to, toEnd.side, toEnd.offset);
    const self = edge.from === edge.to;
    const componentIndex = componentOf.get(edge.from) ?? 0;
    const bounds = componentBounds.get(componentIndex);
    const fromRank = rank.get(edge.from);
    const toRank = rank.get(edge.to);
    const back = self || (fromRank !== undefined && toRank !== undefined && toRank <= fromRank);
    const long = !back && fromRank !== undefined && toRank !== undefined && toRank - fromRank > 1;
    const sourceBand = bandFor(edge.from);
    const targetBand = bandFor(edge.to);
    const axis = verticalOffset(direction);
    const laneGap = Math.max(16, options.rankGap);
    const corridor = Math.max(2, Math.min(options.edgeGap, options.siblingGap / 4));
    laneStep = Math.max(14, Math.min(26, corridor + 10));
    const loopOut = Math.max(6, Math.min(18, options.siblingGap / 2));
    const fallbackSpan = bounds
      ? { minX: bounds.x, minY: bounds.y, maxX: bounds.x + bounds.w, maxY: bounds.y + bounds.h }
      : null;

    let points: Point[];
    if (self && sourceBand) {
      if (axis) {
        const x1 = from.x + from.w + corridor;
        const x2 = x1 + loopOut;
        const top = laneBefore(sourceBand, direction, laneGap);
        const bottom = laneAfter(sourceBand, direction, laneGap);
        points = [
          fromPoint,
          { x: x1, y: fromPoint.y },
          { x: x1, y: top },
          { x: x2, y: top },
          { x: x2, y: bottom },
          { x: x1, y: bottom },
          { x: x1, y: toPoint.y },
          toPoint,
        ];
      } else {
        const y1 = from.y + from.h + corridor;
        const y2 = y1 + loopOut;
        const left = Math.min(fromPoint.x, toPoint.x) - 16;
        const right = Math.max(fromPoint.x, toPoint.x) + 16;
        points = [
          fromPoint,
          { x: fromPoint.x, y: y1 },
          { x: left, y: y1 },
          { x: left, y: y2 },
          { x: right, y: y2 },
          { x: right, y: y1 },
          { x: toPoint.x, y: y1 },
          toPoint,
        ];
      }
    } else if (long && bounds && sourceBand && targetBand) {
      // A long edge gets its own side lane inside each gap. Without this,
      // every long edge from one rank runs along the same line.
      // A gap is named by the lower rank on each side, so `after k` and
      // `before k+1` use one allocator and cannot hand out the same lane.
      const sourceLane =
        laneAfter(sourceBand, direction, laneGap) + slotFor(`gap:${fromRank ?? 0}`);
      const targetLane =
        laneBefore(targetBand, direction, laneGap) - slotFor(`gap:${(toRank ?? 1) - 1}`);
      const span = spanOf(fromRank ?? 0, toRank ?? 0) ?? fallbackSpan;
      const outer =
        (axis ? (span?.minX ?? bounds.x) : (span?.minY ?? bounds.y)) -
        DUMMY_GAP -
        outerLane++ * laneStep;
      if (axis) {
        const x1 = from.x - corridor;
        points = [
          fromPoint,
          { x: x1, y: fromPoint.y },
          { x: x1, y: sourceLane },
          { x: outer, y: sourceLane },
          { x: outer, y: targetLane },
          { x: toPoint.x, y: targetLane },
          toPoint,
        ];
      } else {
        const y1 = from.y - corridor;
        points = [
          fromPoint,
          { x: fromPoint.x, y: y1 },
          { x: sourceLane, y: y1 },
          { x: sourceLane, y: outer },
          { x: targetLane, y: outer },
          { x: targetLane, y: toPoint.y },
          toPoint,
        ];
      }
    } else if (back && bounds && sourceBand && targetBand) {
      // Every return gets its own lane outside the band, so returns from one
      // rank never share a trunk with an unrelated line.
      const outward = direction === "down" || direction === "right" ? -1 : 1;
      // Leave the source on its outer side, not above it: the run to the
      // outer lane then stays outside the graph instead of crossing it.
      const sourceLane =
        laneAfter(sourceBand, direction, laneGap) -
        outward * slotFor(`gap:${fromRank ?? 0}`);
      // Approach the target from its far side, so the route goes around
      // the rank instead of running through another box in that rank.
      const targetLane =
        laneBefore(targetBand, direction, laneGap) +
        outward * slotFor(`gap:${(toRank ?? 1) - 1}`);
      const span = spanOf(fromRank ?? 0, toRank ?? 0) ?? fallbackSpan;
      const outer =
        (axis
          ? (span?.maxX ?? bounds.x + bounds.w)
          : (span?.maxY ?? bounds.y + bounds.h)) +
        DUMMY_GAP +
        outerLane++ * laneStep;
      if (axis) {
        const x1 = from.x + from.w + corridor;
        const x2 = to.x + to.w + corridor;
        points = [
          fromPoint,
          { x: x1, y: fromPoint.y },
          { x: x1, y: sourceLane },
          { x: outer, y: sourceLane },
          { x: outer, y: targetLane },
          { x: x2, y: targetLane },
          { x: x2, y: toPoint.y },
          toPoint,
        ];
      } else {
        const y1 = from.y + from.h + corridor;
        const y2 = to.y + to.h + corridor;
        points = [
          fromPoint,
          { x: fromPoint.x, y: y1 },
          { x: sourceLane, y: y1 },
          { x: sourceLane, y: outer },
          { x: targetLane, y: outer },
          { x: targetLane, y: y2 },
          { x: toPoint.x, y: y2 },
          toPoint,
        ];
      }
    } else if (sourceBand && targetBand) {
      // Unrelated forward edges get separate lanes in the gap. One turn per
      // edge is enough: the lane stays above the target rank.
      const shift = slotFor(`gap:${fromRank ?? 0}`);
      points = [fromPoint];
      const lane = laneAfter(sourceBand, direction, laneGap) + shift;
      points.push(axis ? { x: fromPoint.x, y: lane } : { x: lane, y: fromPoint.y });
      points.push(axis ? { x: toPoint.x, y: lane } : { x: lane, y: toPoint.y });
      points.push(toPoint);
    } else {
      points = [fromPoint, toPoint];
    }
    points = simplifyPoints(points);

    const targetNode = byId.get(edge.to);
    const targetText = (targetNode?.text ?? edge.to)
      .replace(/\*\*\*|\*\*|\*|__/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const shortText =
      edge.to === start
        ? "Start"
        : targetText.length > 14
          ? `${targetText.slice(0, 13)}…`
          : targetText;
    // A return edge becomes a short tagged stump by default. The tag still
    // names the target, so the reader knows where the branch goes without a
    // long line that crosses the whole tree. `{stub: false}` keeps one full.
    const stub =
      edge.stub === true || (edge.stub !== false && back && options.loopbacks === "auto");

    if (stub) {
      const gap = Math.max(22, options.siblingGap * 0.8);
      const outward = verticalOffset(direction)
        ? { x: gap, y: gap * 0.55 }
        : { x: gap * 0.55, y: gap };
      const end = { x: fromPoint.x + outward.x, y: fromPoint.y + outward.y };
      points = simplifyPoints([
        fromPoint,
        { x: fromPoint.x + outward.x * 0.45, y: fromPoint.y + outward.y * 0.1 },
        end,
      ]);
      const route: EdgeRoute = {
        id: edge.id,
        from: edge.from,
        to: edge.to,
        points,
        back,
        style: (edge.style ?? options.edgeStyle) as EdgeRoute["style"],
        stub: true,
        stubText: `↩ ${shortText}`,
      };
      if (edge.icon !== undefined) route.icon = edge.icon;
      const label = { x: end.x + gap * 0.6, y: end.y + gap * 0.35 };
      route.label = label;
      routeLabels.push({ text: route.stubText ?? shortText, x: label.x, y: label.y, icon: false });
      routes.push(route);
      return;
    }

    const route: EdgeRoute = {
      id: edge.id,
      from: edge.from,
      to: edge.to,
      points,
      back,
      style: (edge.style ?? options.edgeStyle) as EdgeRoute["style"],
    };
    if (edge.icon !== undefined) route.icon = edge.icon;
    if (edge.label) {
      const position = labelPoint(points, edge.labelPos ?? 0.5, options.labelGap);
      route.label = position;
      routeLabels.push({ text: edge.label, x: position.x, y: position.y, icon: !!edge.icon });
    } else if (edge.icon !== undefined) {
      // An icon-only edge still needs a label spot, or the icon disappears.
      const position = labelPoint(points, edge.labelPos ?? 0.5, options.labelGap);
      route.label = position;
      routeLabels.push({ text: "", x: position.x, y: position.y, icon: true });
    }
    routes.push(route);
  });

  return { routes, routeLabels };
}
