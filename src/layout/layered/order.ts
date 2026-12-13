/** Cross-axis ordering: barycenter sweeps, alignment and candidate scoring. */
import type { Item, Pair } from "./types";

export function sweep(ranks: Map<number, Item[]>, downward: boolean): void {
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

export function align(ranks: Map<number, Item[]>, downward: boolean, gap: number): void {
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

export function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function resetCross(order: Map<number, Item[]>, siblingGap: number): void {
  for (const list of order.values()) {
    const total =
      list.reduce((sum, item) => sum + item.crossSize, 0) +
      siblingGap * Math.max(0, list.length - 1);
    let cursor = -total / 2;
    for (const item of list) {
      item.crossCenter = cursor + item.crossSize / 2;
      cursor += item.crossSize + siblingGap;
    }
  }
}

export function cloneOrder(order: Map<number, Item[]>): Map<number, Item[]> {
  return new Map([...order].map(([rank, list]) => [rank, [...list]]));
}

export function scoreOrder(
  order: Map<number, Item[]>,
  pairs: Pair[],
  itemOf: Map<string, Item>,
  siblingGap: number,
): number {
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
      if ((aFrom.crossCenter - bFrom.crossCenter) * (aTo.crossCenter - bTo.crossCenter) < 0) {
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
      score += Math.abs(gap - siblingGap) * 0.35;
    }
    for (let left = 0; left < list.length; left++) {
      for (let right = left + 1; right < list.length; right++) {
        if (list[left].sortKey > list[right].sortKey) score += 0.5;
      }
    }
  }
  return score;
}

/**
 * Pick cross-axis centers for one component. Small, ungrouped charts try a
 * few cheap arrangements; large charts keep the stable source order, which
 * also keeps the line-separation guarantee.
 */
export function orderItems(
  items: Item[],
  rankMap: Map<number, Item[]>,
  pairs: Pair[],
  itemOf: Map<string, Item>,
  siblingGap: number,
  search: boolean,
): void {
  if (search) {
    const baseOrder = new Map(
      [...rankMap.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([rank, list]): [number, Item[]] => [rank, [...list]]),
    );
    const candidates: Map<number, Item[]>[] = [baseOrder];
    candidates.push(new Map([...baseOrder].map(([rank, list]) => [rank, [...list].reverse()])));
    for (const downward of [true, false]) {
      const order = cloneOrder(baseOrder);
      resetCross(order, siblingGap);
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
      resetCross(candidate, siblingGap);
      align(candidate, true, siblingGap);
      align(candidate, false, siblingGap);
      const score = scoreOrder(candidate, pairs, itemOf, siblingGap);
      if (score < bestScore) {
        bestScore = score;
        bestCenters = new Map(items.map((item) => [item.id, item.crossCenter]));
      }
    }
    for (const item of items) item.crossCenter = bestCenters.get(item.id) ?? item.crossCenter;
    return;
  }

  const stableRanks = new Map([...rankMap.entries()].sort((a, b) => a[0] - b[0]));
  resetCross(stableRanks, siblingGap);
  sweep(stableRanks, true);
  sweep(stableRanks, false);
  sweep(stableRanks, true);
  sweep(stableRanks, false);
  align(stableRanks, true, siblingGap);
  align(stableRanks, false, siblingGap);
}
