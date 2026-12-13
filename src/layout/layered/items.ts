/** Measure nodes, rank them and insert one dummy item per rank a long edge crosses. */
import type { GraphNode, NodeId } from "../../model/types";
import type { LayoutContext, NodeBox } from "../contract";
import { measureNode } from "../measure";
import type { Item, Pair } from "./types";

export interface MeasuredComponent {
  items: Item[];
  rankMap: Map<number, Item[]>;
  rankSizes: Map<number, number>;
}

export interface MeasureInput {
  component: NodeId[];
  componentIndex: number;
  byId: Map<NodeId, GraphNode>;
  pairs: Pair[];
  ranks: Map<string, number>;
  preorder: Map<string, number>;
  options: LayoutContext["options"];
  context: LayoutContext;
  horizontal: boolean;
  itemOf: Map<string, Item>;
}

export function measureItems(input: MeasureInput): MeasuredComponent {
  const {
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
  } = input;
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

  return { items, rankMap, rankSizes };
}
