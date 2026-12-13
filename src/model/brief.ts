import type { GraphDoc, GraphNode, NodeId } from "./types";
import { getStart, maxDepth } from "./doc";

export interface BriefOptions {
  /** Child levels to keep below the start. Default 1. */
  depth?: number;
  /** Keep at most this many nodes, including the start. Default 18. */
  maxNodes?: number;
}

function cloneNode(node: GraphNode): GraphNode {
  return {
    ...node,
    attrs: node.attrs ? { ...node.attrs } : undefined,
    classes: node.classes ? [...node.classes] : undefined,
    media: node.media ? { ...node.media } : undefined,
    pos: node.pos ? { ...node.pos } : undefined,
    size: node.size ? { ...node.size } : undefined,
  };
}

/**
 * A short, incomplete view of the same tree. It keeps the start and the first
 * child levels, and marks every cut branch with the number of hidden children.
 * The full document is not changed.
 */
export function briefDoc(doc: GraphDoc, options: BriefOptions = {}): GraphDoc {
  const depthLimit = Math.max(0, options.depth ?? 1);
  const maxNodes = Math.max(1, options.maxNodes ?? 18);
  const start = getStart(doc);
  if (!start) return doc;

  const byId = new Map<NodeId, GraphNode>(doc.nodes.map((node) => [node.id, node]));
  const children = new Map<NodeId, NodeId[]>();
  for (const edge of doc.edges) {
    if (edge.role !== "child" || edge.sequence) continue;
    const list = children.get(edge.from) ?? [];
    if (!list.includes(edge.to)) list.push(edge.to);
    children.set(edge.from, list);
  }

  const keep = new Set<NodeId>([start.id]);
  const queue: { id: NodeId; depth: number }[] = [{ id: start.id, depth: 0 }];
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (current.depth >= depthLimit || keep.size >= maxNodes) continue;
    for (const child of children.get(current.id) ?? []) {
      if (keep.has(child) || keep.size >= maxNodes) continue;
      keep.add(child);
      queue.push({ id: child, depth: current.depth + 1 });
    }
  }

  // A root with one child is not a choice yet. Follow only that entry chain
  // until the tree reaches its first branch, then show the options of that
  // branch. Do not expand single-child steps below a branch that already has
  // several options (Wingspan has four actions with one resolver each).
  const chain = new Set<NodeId>([start.id]);
  let current = start.id;
  while (keep.size < maxNodes) {
    const kids = children.get(current) ?? [];
    if (kids.length !== 1) break;
    const child = kids[0];
    if (chain.has(child)) break;
    keep.add(child);
    chain.add(child);
    current = child;
  }
  if (chain.size > 1) {
    for (const child of children.get(current) ?? []) {
      if (keep.size >= maxNodes) break;
      keep.add(child);
    }
  }

  const nodes: GraphNode[] = [];
  for (const node of doc.nodes) {
    if (!keep.has(node.id)) continue;
    const copy = cloneNode(node);
    const hidden = (children.get(node.id) ?? []).filter((child) => !keep.has(child)).length;
    if (hidden) copy.briefMore = hidden;
    nodes.push(copy);
  }

  const edges = doc.edges.filter((edge) => keep.has(edge.from) && keep.has(edge.to));
  return { ...doc, meta: { ...doc.meta }, nodes, edges };
}

/** `auto` keeps a big tree short and a small tree whole. */
export function isLargeTree(doc: GraphDoc): boolean {
  return doc.nodes.length > 12 || maxDepth(doc) > 4;
}
