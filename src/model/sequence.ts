import type { GraphDoc, NodeId } from "./types";
import { getStart, nodeById } from "./doc";

/**
 * A step often lists a whole turn as siblings: roll, act, end. Those are not
 * choices. If one sibling can reach another, the direct edge is a shortcut to
 * a later step. Mark it as a sequence edge so the tree, the short view, the
 * list view and walk mode show the real order.
 */
export function markSequence(doc: GraphDoc): GraphDoc {
  const start = getStart(doc);
  if (!start) return doc;
  const outgoing = doc.edges.filter(
    (edge) => !edge.sequence && edge.from !== edge.to && edge.to !== start.id,
  );
  if (outgoing.length < 2) return doc;

  const reaches = (from: NodeId, target: NodeId, parent: NodeId): boolean => {
    const seen = new Set<NodeId>([from]);
    const queue: NodeId[] = [from];
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      if (current === target) return true;
      // A path through the parent or the start is a loop, not a later step.
      if (current === parent || current === start.id) continue;
      for (const edge of doc.edges) {
        if (edge.from !== current || edge.sequence) continue;
        if (!nodeById(doc, edge.to) || seen.has(edge.to)) continue;
        seen.add(edge.to);
        queue.push(edge.to);
      }
    }
    return false;
  };

  const byParent = new Map<NodeId, typeof outgoing>();
  for (const edge of outgoing) {
    const list = byParent.get(edge.from) ?? [];
    list.push(edge);
    byParent.set(edge.from, list);
  }

  const shortcuts = new Set<string>();
  for (const [parent, edges] of byParent) {
    if (edges.length < 2) continue;
    for (const edge of edges) {
      // A labelled edge is an answer the reader can give, never a shortcut.
      if (edge.label) continue;
      for (const other of edges) {
        if (other === edge) continue;
        // Both directions mean a cycle between choices, so neither is later.
        if (reaches(other.to, edge.to, parent) && !reaches(edge.to, other.to, parent)) {
          shortcuts.add(edge.id);
          break;
        }
      }
    }
  }
  if (!shortcuts.size) return doc;
  return {
    ...doc,
    edges: doc.edges.map((edge) =>
      shortcuts.has(edge.id) ? { ...edge, sequence: true } : edge,
    ),
  };
}
