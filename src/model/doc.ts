import type { Direction, GraphDoc, GraphEdge, GraphNode, NodeId } from "./types";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Overlap {
  a: string;
  b: string;
}

/** Nodes with no child edge into them. Other roots start separate components. */
export function roots(doc: GraphDoc): GraphNode[] {
  const childTargets = new Set<NodeId>();
  for (const edge of doc.edges) {
    if (edge.role === "child") childTargets.add(edge.to);
  }
  return doc.nodes.filter((node) => !childTargets.has(node.id));
}

/** Nodes with no incoming edge at all. The generic start of a hand-built graph. */
export function sources(doc: GraphDoc): GraphNode[] {
  const targets = new Set<NodeId>();
  for (const edge of doc.edges) targets.add(edge.to);
  return doc.nodes.filter((node) => !targets.has(node.id));
}

export function parentOf(doc: GraphDoc, id: NodeId): GraphNode | undefined {
  const edge = doc.edges.find((candidate) => candidate.role === "child" && candidate.to === id);
  if (!edge) return undefined;
  return doc.nodes.find((node) => node.id === edge.from);
}

export function childEdgeInto(doc: GraphDoc, id: NodeId): GraphEdge | undefined {
  return doc.edges.find((candidate) => candidate.role === "child" && candidate.to === id);
}

export function childrenOf(doc: GraphDoc, id: NodeId): GraphNode[] {
  const ids: NodeId[] = [];
  for (const edge of doc.edges) {
    if (edge.role === "child" && edge.from === id && !ids.includes(edge.to)) ids.push(edge.to);
  }
  return ids.map((childId) => doc.nodes.find((node) => node.id === childId)).filter((node): node is GraphNode => !!node);
}

export function outgoing(doc: GraphDoc, id: NodeId): GraphEdge[] {
  return doc.edges.filter((edge) => edge.from === id);
}

/** Child nodes a reader can see. Sequence shortcuts are not choices. */
export function visibleChildrenOf(doc: GraphDoc, id: NodeId): GraphNode[] {
  const ids: NodeId[] = [];
  for (const edge of doc.edges) {
    if (edge.role !== "child" || edge.from !== id || edge.sequence) continue;
    if (!ids.includes(edge.to)) ids.push(edge.to);
  }
  return ids
    .map((childId) => nodeById(doc, childId))
    .filter((node): node is GraphNode => !!node);
}

/** Outgoing edges a reader can take. Sequence shortcuts are not choices. */
export function visibleOutgoing(doc: GraphDoc, id: NodeId): GraphEdge[] {
  return outgoing(doc, id).filter((edge) => !edge.sequence);
}

export function incoming(doc: GraphDoc, id: NodeId): GraphEdge[] {
  return doc.edges.filter((edge) => edge.to === id);
}

export function nodeById(doc: GraphDoc, id: NodeId): GraphNode | undefined {
  return doc.nodes.find((node) => node.id === id);
}

/**
 * The entry point: meta.start, else the first outline root when the doc has
 * child edges, else the first source, else the first node.
 */
export function getStart(doc: GraphDoc): GraphNode | undefined {
  const named = doc.meta.start;
  if (named) {
    const found = nodeById(doc, named);
    if (found) return found;
  }
  if (doc.edges.some((edge) => edge.role === "child")) {
    const firstRoot = roots(doc)[0];
    if (firstRoot) return firstRoot;
  }
  const source = sources(doc)[0];
  if (source) return source;
  return doc.nodes[0];
}

export function getDirection(doc: GraphDoc, fallback: Direction = "down"): Direction {
  const value = doc.meta.direction;
  return value === "down" || value === "right" || value === "up" || value === "left" ? value : fallback;
}

/** Breadth-first node ids from the start, following every edge. */
export function pathFromStart(doc: GraphDoc): NodeId[] {
  const start = getStart(doc);
  if (!start) return [];
  const seen = new Set<NodeId>([start.id]);
  const order: NodeId[] = [start.id];
  for (let index = 0; index < order.length; index++) {
    const current = order[index];
    for (const edge of doc.edges) {
      if (edge.from === current && !seen.has(edge.to) && nodeById(doc, edge.to)) {
        seen.add(edge.to);
        order.push(edge.to);
      }
    }
  }
  return order;
}

export function isReachable(doc: GraphDoc, id: NodeId): boolean {
  return pathFromStart(doc).includes(id);
}

/** Longest chain of child edges. Cycle safe. */
export function maxDepth(doc: GraphDoc): number {
  const childMap = new Map<NodeId, NodeId[]>();
  for (const edge of doc.edges) {
    if (edge.role !== "child") continue;
    const list = childMap.get(edge.from) ?? [];
    if (!list.includes(edge.to)) list.push(edge.to);
    childMap.set(edge.from, list);
  }
  const memo = new Map<NodeId, number>();
  const walk = (id: NodeId, trail: Set<NodeId>): number => {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    if (trail.has(id)) return 0;
    trail.add(id);
    let best = 1;
    for (const child of childMap.get(id) ?? []) {
      best = Math.max(best, 1 + walk(child, trail));
    }
    trail.delete(id);
    memo.set(id, best);
    return best;
  };
  let depth = 0;
  for (const node of doc.nodes) depth = Math.max(depth, walk(node.id, new Set()));
  return depth;
}

/** Intersections between boxes, named by their key in the map. */
export function findOverlaps(boxes: Map<string, Box>): Overlap[] {
  const entries: [string, Box][] = [...boxes.entries()];
  const overlaps: Overlap[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [aId, a] = entries[i];
      const [bId, b] = entries[j];
      const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
      if (!apart) overlaps.push({ a: aId, b: bId });
    }
  }
  return overlaps;
}
