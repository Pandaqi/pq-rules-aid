/** Graph preparation: cycles, connected components, ranks and source order. */
import { sources } from "../../model/doc";
import type { GraphNode, NodeId } from "../../model/types";
import { keyOf, type Pair, uniq } from "./types";

/** Iterative DFS. An edge to a node on the stack closes a cycle. */
export function findBackEdges(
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
    ...sources({
      meta: {},
      nodes,
      edges: pairs.map((pair) => ({ id: pair.key, from: pair.from, to: pair.to })),
    }).map((node) => node.id),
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

export function componentsOf(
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

/** Longest path from the sources. Return edges are ignored. */
export function ranksOf(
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

/** Stable depth-first order, so sibling subtrees stay together. */
export function preorderOf(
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
