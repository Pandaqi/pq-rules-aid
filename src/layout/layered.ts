/**
 * The layered engine: a small subset of dagre/ELK. Longest-path ranks, four
 * barycenter sweeps, dummy corridors for long edges, and routes that never run
 * through a node box. It never reads the DOM.
 */
import type { Direction, EdgeStyle, GraphEdge, GraphNode, NodeId, Port } from "../model/types";
import { getStart, sources } from "../model/doc";
import type {
  EdgeRoute,
  GroupBox,
  LayoutContext,
  LayoutEngine,
  LayoutResult,
  NodeBox,
} from "./contract";
import { groupBoxes } from "./groups";
import {
  type Point,
  centerOf,
  labelPoint,
  portPoint,
  round,
  sideLength,
  spreadOffsets,
  unionBox,
} from "./geometry";
import { measureNode, styleOf } from "./measure";

interface Item {
  id: string;
  dummy: boolean;
  node?: GraphNode;
  box?: NodeBox;
  rank: number;
  component: number;
  sortKey: number;
  rankSize: number;
  crossSize: number;
  crossCenter: number;
  above: Item[];
  below: Item[];
}

interface Pair {
  key: string;
  from: NodeId;
  to: NodeId;
  back: boolean;
}

const DUMMY_GAP = 24;
// One lane per route in a gap, 2 px apart. Twelve lanes fit inside the
// default 56 px rank gap; the gallery test guards this limit.
const LANE_SLOTS = 12;
const LANE_STEP = 2;

function keyOf(from: string, to: string): string {
  return `${from}\u0000${to}`;
}

function uniq<T>(values: T[]): T[] {
  return [...new Set(values)];
}

/** Iterative DFS. An edge to a node on the stack closes a cycle. */
function findBackEdges(
  nodes: GraphNode[],
  pairs: Pair[],
  start: NodeId | undefined,
): Set<string> {
  const outgoing = new Map<string, string[]>();
  for (const pair of pairs) {
    const list = outgoing.get(pair.from) ?? [];
    list.push(pair.to);
    outgoing.set(pair.from, list);
  }

  const state = new Map<string, 1 | 2>();
  const back = new Set<string>();
  const roots = uniq([
    ...(start ? [start] : []),
    ...sources({ meta: {}, nodes, edges: pairs.map((pair) => ({ id: pair.key, from: pair.from, to: pair.to })) }).map(
      (node) => node.id,
    ),
    ...nodes.map((node) => node.id),
  ]);

  for (const root of roots) {
    if (state.has(root)) continue;
    const stack: { id: string; next: number }[] = [{ id: root, next: 0 }];
    state.set(root, 1);
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const list = outgoing.get(frame.id) ?? [];
      if (frame.next >= list.length) {
        state.set(frame.id, 2);
        stack.pop();
        continue;
      }
      const to = list[frame.next++];
      const seen = state.get(to);
      if (seen === 1) back.add(keyOf(frame.id, to));
      else if (seen === undefined) {
        state.set(to, 1);
        stack.push({ id: to, next: 0 });
      }
    }
  }
  return back;
}

function componentsOf(
  nodes: GraphNode[],
  pairs: Pair[],
  start: NodeId | undefined,
): { order: NodeId[][]; componentOf: Map<string, number> } {
  const neighbours = new Map<string, string[]>();
  for (const pair of pairs) {
    const fromList = neighbours.get(pair.from) ?? [];
    fromList.push(pair.to);
    neighbours.set(pair.from, fromList);
    const toList = neighbours.get(pair.to) ?? [];
    toList.push(pair.from);
    neighbours.set(pair.to, toList);
  }

  const order: NodeId[][] = [];
  const componentOf = new Map<string, number>();
  const roots = uniq([...(start ? [start] : []), ...nodes.map((node) => node.id)]);

  for (const root of roots) {
    if (componentOf.has(root)) continue;
    const index = order.length;
    const group: NodeId[] = [];
    const queue = [root];
    componentOf.set(root, index);
    while (queue.length) {
      const id = queue.shift() as string;
      group.push(id);
      for (const next of neighbours.get(id) ?? []) {
        if (componentOf.has(next)) continue;
        componentOf.set(next, index);
        queue.push(next);
      }
    }
    order.push(group);
  }
  return { order, componentOf };
}

function ranksOf(
  component: NodeId[],
  pairs: Pair[],
  backEdges: Set<string>,
): Map<string, number> {
  const inside = new Set(component);
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  for (const id of component) incoming.set(id, 0);
  for (const pair of pairs) {
    if (pair.back || pair.from === pair.to) continue;
    if (!inside.has(pair.from) || !inside.has(pair.to)) continue;
    incoming.set(pair.to, (incoming.get(pair.to) ?? 0) + 1);
    const list = outgoing.get(pair.from) ?? [];
    list.push(pair.to);
    outgoing.set(pair.from, list);
  }

  const ranks = new Map<string, number>();
  const queue = component.filter((id) => (incoming.get(id) ?? 0) === 0);
  for (const id of queue) ranks.set(id, 0);
  while (queue.length) {
    const id = queue.shift() as string;
    const rank = ranks.get(id) ?? 0;
    for (const to of outgoing.get(id) ?? []) {
      ranks.set(to, Math.max(ranks.get(to) ?? 0, rank + 1));
      const next = (incoming.get(to) ?? 1) - 1;
      incoming.set(to, next);
      if (next === 0) queue.push(to);
    }
  }
  for (const id of component) if (!ranks.has(id)) ranks.set(id, 0);
  return ranks;
}

function preorderOf(
  component: NodeId[],
  pairs: Pair[],
  ranks: Map<string, number>,
): Map<string, number> {
  const inside = new Set(component);
  const next = new Map<string, string[]>();
  for (const pair of pairs) {
    if (pair.back || pair.from === pair.to) continue;
    if (!inside.has(pair.from) || !inside.has(pair.to)) continue;
    const list = next.get(pair.from) ?? [];
    list.push(pair.to);
    next.set(pair.from, list);
  }
  const incoming = new Set<string>();
  for (const id of component) {
    for (const to of next.get(id) ?? []) incoming.add(to);
  }
  const roots = component.filter((id) => !incoming.has(id));
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (root: string): void => {
    if (seen.has(root)) return;
    const stack = [root];
    while (stack.length) {
      const id = stack.pop() as string;
      if (seen.has(id)) continue;
      seen.add(id);
      order.push(id);
      // Children keep the order they have in the document, so sibling
      // subtrees stay together and the chart reads like the source file.
      const children = [...(next.get(id) ?? [])].sort(
        (a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0),
      );
      for (let index = children.length - 1; index >= 0; index--) stack.push(children[index]);
    }
  };
  for (const root of roots) visit(root);
  for (const id of component) visit(id);

  const result = new Map<string, number>();
  order.forEach((id, index) => result.set(id, index));
  return result;
}

function sweep(
  ranks: Map<number, Item[]>,
  downward: boolean,
): void {
  const keys = [...ranks.keys()].sort((a, b) => (downward ? a - b : b - a));
  for (const rank of keys) {
    const items = ranks.get(rank);
    if (!items || items.length < 2) continue;
    const other = ranks.get(downward ? rank - 1 : rank + 1);
    if (!other) continue;
    const position = new Map(other.map((item, index) => [item.id, index]));
    const current = new Map(items.map((item, index) => [item.id, index]));
    const keyed = items.map((item) => {
      const neighbours = (downward ? item.above : item.below).filter(
        (neighbour) => neighbour.rank === (downward ? rank - 1 : rank + 1),
      );
      const average = neighbours.length
        ? neighbours.reduce((sum, neighbour) => sum + (position.get(neighbour.id) ?? 0), 0) /
          neighbours.length
        : current.get(item.id) ?? 0;
      return { item, average, index: current.get(item.id) ?? 0 };
    });
    keyed.sort(
      (a, b) =>
        a.average - b.average ||
        a.index - b.index ||
        a.item.id.localeCompare(b.item.id),
    );
    ranks.set(
      rank,
      keyed.map((entry) => entry.item),
    );
  }
}

function align(
  ranks: Map<number, Item[]>,
  downward: boolean,
  gap: number,
): void {
  const keys = [...ranks.keys()].sort((a, b) => (downward ? a - b : b - a));
  for (const rank of keys) {
    const items = ranks.get(rank);
    if (!items || !items.length) continue;
    const keyed = items.map((item, index) => {
      const neighbours = downward ? item.above : item.below;
      const median = neighbours.length
        ? medianOf(neighbours.map((neighbour) => neighbour.crossCenter))
        : item.crossCenter;
      return { item, desired: median, index };
    });
    keyed.sort(
      (a, b) =>
        a.desired - b.desired ||
        a.index - b.index ||
        a.item.id.localeCompare(b.item.id),
    );

    let cursor = -Infinity;
    const placed: { item: Item; left: number }[] = [];
    for (const { item, desired } of keyed) {
      let left = desired - item.crossSize / 2;
      if (Number.isFinite(cursor) && left < cursor + gap) left = cursor + gap;
      placed.push({ item, left });
      cursor = left + item.crossSize;
    }
    // Keep each node near its parent or children. Do not re-center the whole
    // rank: that pulls a small subtree (one group) under the rest of the tree.
    for (const entry of placed) entry.item.crossCenter = entry.left + entry.item.crossSize / 2;
  }
}

function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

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

function routeKey(edgeIndex: number, end: "from" | "to"): string {
  return `${edgeIndex}|${end}`;
}

function spreadEndpoints(endpoints: Endpoint[], gap: number): Map<string, number> {
  const groups = new Map<string, Endpoint[]>();
  for (const endpoint of endpoints) {
    const key = `${endpoint.nodeId}|${endpoint.side}`;
    const list = groups.get(key) ?? [];
    list.push(endpoint);
    groups.set(key, list);
  }
  const offsets = new Map<string, number>();
  for (const list of groups.values()) {
    list.sort((a, b) => {
      const aCenter = centerOf(a.other);
      const bCenter = centerOf(b.other);
      const aValue = a.side === "top" || a.side === "bottom" ? aCenter.x : aCenter.y;
      const bValue = b.side === "top" || b.side === "bottom" ? bCenter.x : bCenter.y;
      return aValue - bValue || a.edgeIndex - b.edgeIndex || a.end.localeCompare(b.end);
    });
    const values = spreadOffsets(list.length, sideLength(list[0].box, list[0].side), gap);
    list.forEach((endpoint, index) => offsets.set(routeKey(endpoint.edgeIndex, endpoint.end), values[index]));
  }
  return offsets;
}

interface Band {
  low: number;
  high: number;
}

/** The safe lane just after a rank band, in the direction of increasing rank. */
function laneAfter(band: Band, direction: Direction, gap: number): number {
  const offset = Math.max(6, gap) / 2;
  if (direction === "down") return band.high + offset;
  if (direction === "up") return band.low - offset;
  if (direction === "right") return band.high + offset;
  return band.low - offset;
}

/** The safe lane just before a rank band, in the direction of increasing rank. */
function laneBefore(band: Band, direction: Direction, gap: number): number {
  const offset = Math.max(6, gap) / 2;
  if (direction === "down") return band.low - offset;
  if (direction === "up") return band.high + offset;
  if (direction === "right") return band.low - offset;
  return band.high + offset;
}

/** Drop duplicate and collinear waypoints, so paths and labels stay clean. */
function simplifyPoints(points: Point[]): Point[] {
  const spaced: Point[] = [];
  for (const point of points) {
    const last = spaced[spaced.length - 1];
    if (!last || Math.abs(last.x - point.x) > 0.01 || Math.abs(last.y - point.y) > 0.01) {
      spaced.push(point);
    }
  }
  const result: Point[] = [];
  for (let index = 0; index < spaced.length; index++) {
    const previous = result[result.length - 1];
    const current = spaced[index];
    const next = spaced[index + 1];
    const collinear =
      previous &&
      next &&
      ((Math.abs(previous.x - current.x) < 0.01 && Math.abs(current.x - next.x) < 0.01) ||
        (Math.abs(previous.y - current.y) < 0.01 && Math.abs(current.y - next.y) < 0.01));
    if (collinear) continue;
    result.push(current);
  }
  return result;
}

class LayeredEngine implements LayoutEngine {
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
      const items: Item[] = [];

      for (const id of component) {
        const node = byId.get(id);
        if (!node) continue;
        const shape = options.shapeFor(node);
        const measured = measureNode(node, context, shape);
        const item: Item = {
          id,
          dummy: false,
          node,
          box: measured.box,
          rank: ranks.get(id) ?? 0,
          component: componentIndex,
          sortKey: preorder.get(id) ?? 0,
          rankSize: 0,
          crossSize: 0,
          crossCenter: 0,
          above: [],
          below: [],
        };
        items.push(item);
        itemOf.set(id, item);
      }

      for (const pair of pairs) {
        if (pair.back || pair.from === pair.to) continue;
        const source = itemOf.get(pair.from);
        const target = itemOf.get(pair.to);
        if (!source || !target || source.component !== componentIndex) continue;
        const from = source.rank;
        const to = target.rank;
        if (to - from <= 1) {
          if (to > from) {
            source.below.push(target);
            target.above.push(source);
          }
          continue;
        }
        const chain: Item[] = [source];
        for (let step = from + 1; step < to; step++) {
          const dummy: Item = {
            id: `__dummy:${pair.key}:${step}`,
            dummy: true,
            rank: step,
            component: componentIndex,
            sortKey: source.sortKey + 0.01 + (step - from) * 0.001,
            rankSize: 0,
            crossSize: 0,
            crossCenter: 0,
            above: [],
            below: [],
          };
          chain.push(dummy);
          items.push(dummy);
          itemOf.set(dummy.id, dummy);
        }
        chain.push(target);
        for (let index = 1; index < chain.length; index++) {
          chain[index - 1].below.push(chain[index]);
          chain[index].above.push(chain[index - 1]);
        }
      }

      const rankMap = new Map<number, Item[]>();
      for (const item of items) {
        const list = rankMap.get(item.rank) ?? [];
        list.push(item);
        rankMap.set(item.rank, list);
      }
      for (const list of rankMap.values()) {
        list.sort(
          (a, b) =>
            a.sortKey - b.sortKey ||
            Number(a.dummy) - Number(b.dummy) ||
            a.id.localeCompare(b.id),
        );
      }

      for (const item of items) {
        if (item.dummy) continue;
        item.rankSize = horizontal ? (item.box as NodeBox).w : (item.box as NodeBox).h;
        item.crossSize = horizontal ? (item.box as NodeBox).h : (item.box as NodeBox).w;
      }

      const rankSizes = new Map<number, number>();
      for (const [value, list] of rankMap) {
        let size = 0;
        for (const item of list) size = Math.max(size, item.rankSize);
        rankSizes.set(value, size || options.fontSize);
      }
      for (const list of rankMap.values()) {
        for (const item of list) {
          if (!item.dummy) continue;
          item.rankSize = rankSizes.get(item.rank) ?? options.fontSize;
        }
      }

      // Ordering: try a few cheap arrangements and keep the one with the
      // shortest edges, the most even spacing and the fewest inversions.
      const resetCross = (order: Map<number, Item[]>): void => {
        for (const list of order.values()) {
          const total =
            list.reduce((sum, item) => sum + item.crossSize, 0) +
            options.siblingGap * Math.max(0, list.length - 1);
          let cursor = -total / 2;
          for (const item of list) {
            item.crossCenter = cursor + item.crossSize / 2;
            cursor += item.crossSize + options.siblingGap;
          }
        }
      };
      const cloneOrder = (order: Map<number, Item[]>): Map<number, Item[]> =>
        new Map([...order].map(([rank, list]) => [rank, [...list]]));
      const scoreOrder = (order: Map<number, Item[]>): number => {
        let score = 0;
        for (const pair of pairs) {
          if (pair.back) continue;
          const source = itemOf.get(pair.from);
          const target = itemOf.get(pair.to);
          if (!source || !target) continue;
          score +=
            Math.abs(source.crossCenter - target.crossCenter) +
            Math.abs(source.rank - target.rank) * 2;
        }
        // A crossing line is worse than a slightly longer one.
        const forward = pairs.filter((pair) => !pair.back);
        for (let left = 0; left < forward.length; left++) {
          for (let right = left + 1; right < forward.length; right++) {
            const aFrom = itemOf.get(forward[left].from);
            const aTo = itemOf.get(forward[left].to);
            const bFrom = itemOf.get(forward[right].from);
            const bTo = itemOf.get(forward[right].to);
            if (!aFrom || !aTo || !bFrom || !bTo) continue;
            if (
              (aFrom.crossCenter - bFrom.crossCenter) *
                (aTo.crossCenter - bTo.crossCenter) <
              0
            ) {
              score += 100;
            }
          }
        }
        for (const list of order.values()) {
          const sorted = [...list].sort((a, b) => a.crossCenter - b.crossCenter);
          for (let index = 1; index < sorted.length; index++) {
            const gap =
              sorted[index].crossCenter -
              sorted[index - 1].crossCenter -
              (sorted[index].crossSize + sorted[index - 1].crossSize) / 2;
            score += Math.abs(gap - options.siblingGap) * 0.35;
          }
          for (let left = 0; left < list.length; left++) {
            for (let right = left + 1; right < list.length; right++) {
              if (list[left].sortKey > list[right].sortKey) score += 0.5;
            }
          }
        }
        return score;
      };

      // Large or grouped charts keep the stable source order. The search is
      // for small game trees, where a few pixels decide whether a turn reads
      // cleanly. It also keeps the line-separation guarantee for big charts.
      const searchOrders = doc.nodes.length <= 24;
      if (searchOrders) {
        const baseOrder = new Map(
          [...rankMap.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([rank, list]): [number, Item[]] => [rank, [...list]]),
        );
        const candidates: Map<number, Item[]>[] = [baseOrder];
        candidates.push(
          new Map([...baseOrder].map(([rank, list]) => [rank, [...list].reverse()])),
        );
        for (const downward of [true, false]) {
          const order = cloneOrder(baseOrder);
          resetCross(order);
          sweep(order, downward);
          sweep(order, !downward);
          sweep(order, downward);
          sweep(order, !downward);
          candidates.push(order);
        }
        candidates.push(
          new Map(
            [...baseOrder].map(([rank, list]) => [
              rank,
              [...list].sort(
                (a, b) =>
                  a.sortKey - b.sortKey ||
                  Number(a.dummy) - Number(b.dummy) ||
                  a.id.localeCompare(b.id),
              ),
            ]),
          ),
        );

        let bestScore = Infinity;
        let bestCenters = new Map<string, number>();
        for (const candidate of candidates) {
          resetCross(candidate);
          align(candidate, true, options.siblingGap);
          align(candidate, false, options.siblingGap);
          const score = scoreOrder(candidate);
          if (score < bestScore) {
            bestScore = score;
            bestCenters = new Map(items.map((item) => [item.id, item.crossCenter]));
          }
        }
        for (const item of items) item.crossCenter = bestCenters.get(item.id) ?? item.crossCenter;
      } else {
        const stableRanks = new Map([...rankMap.entries()].sort((a, b) => a[0] - b[0]));
        resetCross(stableRanks);
        sweep(stableRanks, true);
        sweep(stableRanks, false);
        sweep(stableRanks, true);
        sweep(stableRanks, false);
        align(stableRanks, true, options.siblingGap);
        align(stableRanks, false, options.siblingGap);
      }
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
          const y = mirrorRank(direction)
            ? -(start + height)
            : start;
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
      const long =
        !back && fromRank !== undefined && toRank !== undefined && toRank - fromRank > 1;
      const backSide: Port = horizontal ? "bottom" : "right";
      const longSide: Port = horizontal ? "top" : "left";
      const fromDefault: Port = back ? backSide : long ? longSide : forwardSide(direction, true);
      const toDefault: Port = back ? backSide : forwardSide(direction, false);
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
    for (const endpoint of endpoints) endpointMap.set(routeKey(endpoint.edgeIndex, endpoint.end), endpoint);

    const routes: EdgeRoute[] = [];
    const routeLabels: { text: string; x: number; y: number; icon: boolean }[] = [];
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
      const long =
        !back && fromRank !== undefined && toRank !== undefined && toRank - fromRank > 1;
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
        edge.stub === true ||
        (edge.stub !== false && back && options.loopbacks === "auto");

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
          style: (edge.style ?? options.edgeStyle) as EdgeStyle,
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
        style: (edge.style ?? options.edgeStyle) as EdgeStyle,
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

function verticalOffset(direction: LayoutContext["options"]["direction"]): boolean {
  return direction === "down" || direction === "up";
}

function mirrorRank(direction: LayoutContext["options"]["direction"]): boolean {
  return direction === "up" || direction === "left";
}

function forwardSide(direction: LayoutContext["options"]["direction"], from: boolean): Port {
  switch (direction) {
    case "up":
      return from ? "top" : "bottom";
    case "right":
      return from ? "right" : "left";
    case "left":
      return from ? "left" : "right";
    case "down":
    default:
      return from ? "bottom" : "top";
  }
}

export const layeredEngine: LayoutEngine = new LayeredEngine();

export function layoutLayered(
  doc: Parameters<LayoutEngine["layout"]>[0],
  context: LayoutContext,
): LayoutResult {
  return layeredEngine.layout(doc, context);
}


