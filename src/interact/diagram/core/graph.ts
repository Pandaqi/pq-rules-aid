import type { GraphDoc, NodeId } from "../../../model/types";
import type { DiagramState } from "./types";

export function hashDoc(doc: GraphDoc): string {
  let hash = 2166136261;
  const add = (value: string): void => {
    for (let index = 0; index < value.length; index++) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
  };
  add(doc.meta.title ?? "");
  for (const node of doc.nodes) add(`${node.id}\u0000${node.text}\u0000${node.kind}`);
  for (const edge of doc.edges) add(`${edge.from}\u0000${edge.to}\u0000${edge.label ?? ""}`);
  return (hash >>> 0).toString(36);
}

/** Shortest path following every edge; the start itself has a one-node path. */
export function shortestPath(
  doc: GraphDoc,
  startId: NodeId | undefined,
  targetId: NodeId,
): NodeId[] {
  if (!startId) return [targetId];
  if (startId === targetId) return [startId];
  const nodes = new Set(doc.nodes.map((node) => node.id));
  if (!nodes.has(startId) || !nodes.has(targetId)) return [targetId];
  const previous = new Map<NodeId, NodeId>();
  const queue: NodeId[] = [startId];
  const seen = new Set<NodeId>([startId]);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const edge of doc.edges) {
      if (edge.from !== current || seen.has(edge.to) || !nodes.has(edge.to)) continue;
      seen.add(edge.to);
      previous.set(edge.to, current);
      if (edge.to === targetId) {
        const path: NodeId[] = [targetId];
        let cursor = targetId;
        while (cursor !== startId) {
          const parent = previous.get(cursor);
          if (!parent) return [targetId];
          path.unshift(parent);
          cursor = parent;
        }
        return path;
      }
      queue.push(edge.to);
    }
  }
  return [targetId];
}

export function getRule(core: Pick<DiagramState, "ruleBindings" | "doc">, id: NodeId): string | undefined {
  return core.ruleBindings.get(id) ?? core.doc.nodes.find((node) => node.id === id)?.rule;
}
