import type { GraphDoc, GraphNode, NodeId } from "./types";
import { getStart } from "./doc";

/** How much of a tree is on screen. `brief` is the short view. */
export type ViewLevel = "brief" | "medium" | "full";

/** A short view shows at least this many steps, when the tree has them. */
const BRIEF_STEPS = 7;
/** A smaller gap than this is not worth a short view of its own. */
const MIN_HIDDEN = 4;
/** A bigger gap than this gets a middle view between short and full. */
const MEDIUM_GAP = 9;

export interface BriefOptions {
  /** Keep opening steps until the view has at least this many. Default 7. */
  target?: number;
  /** Steps the reader opened by hand. Their next steps are always shown. */
  expanded?: ReadonlySet<NodeId>;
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

/** The steps a reader can go to from each step. Sequence shortcuts do not count. */
function successors(doc: GraphDoc): Map<NodeId, NodeId[]> {
  const known = new Set(doc.nodes.map((node) => node.id));
  const next = new Map<NodeId, NodeId[]>();
  for (const edge of doc.edges) {
    if (edge.sequence || edge.from === edge.to || !known.has(edge.to)) continue;
    const list = next.get(edge.from) ?? [];
    if (!list.includes(edge.to)) list.push(edge.to);
    next.set(edge.from, list);
  }
  return next;
}

/**
 * A short, incomplete view of the same tree. It follows the start to the first
 * real choice, then opens more steps in flow order until there is enough to
 * play with. Every cut step is marked with the number of steps behind it. The
 * full document is not changed.
 */
export function briefDoc(doc: GraphDoc, options: BriefOptions = {}): GraphDoc {
  const start = getStart(doc);
  if (!start) return doc;
  const next = successors(doc);
  const keep = new Set<NodeId>([start.id]);
  const open = (id: NodeId): void => {
    for (const child of next.get(id) ?? []) keep.add(child);
  };

  // A start with one next step is not a choice yet. Follow that entry chain to
  // the first branch, then show the options of that branch.
  let current = start.id;
  for (;;) {
    const kids = next.get(current) ?? [];
    if (kids.length !== 1 || keep.has(kids[0])) break;
    current = kids[0];
    keep.add(current);
  }
  open(current);

  const target = options.target ?? BRIEF_STEPS;
  // A Set iterates in insertion order, including items added on the way.
  for (const id of keep) {
    if (keep.size >= target) break;
    open(id);
  }
  if (options.expanded) {
    for (const id of keep) {
      if (options.expanded.has(id)) open(id);
    }
  }
  if (keep.size === doc.nodes.length) return doc;

  const behind = (id: NodeId): number => {
    const hidden = new Set<NodeId>((next.get(id) ?? []).filter((child) => !keep.has(child)));
    for (const node of hidden) {
      for (const child of next.get(node) ?? []) {
        if (!keep.has(child)) hidden.add(child);
      }
    }
    return hidden.size;
  };

  const nodes: GraphNode[] = [];
  for (const node of doc.nodes) {
    if (!keep.has(node.id)) continue;
    const copy = cloneNode(node);
    const hidden = behind(node.id);
    if (hidden) copy.briefMore = hidden;
    nodes.push(copy);
  }

  const edges = doc.edges.filter((edge) => keep.has(edge.from) && keep.has(edge.to));
  return { ...doc, meta: { ...doc.meta }, nodes, edges };
}

/** The views this tree offers. A small tree only has the full one. */
export function viewLevels(doc: GraphDoc): ViewLevel[] {
  const full = doc.nodes.length;
  const short = briefDoc(doc).nodes.length;
  if (full - short < MIN_HIDDEN) return ["full"];
  if (full - short < MEDIUM_GAP) return ["brief", "full"];
  const middle = viewDoc(doc, "medium").nodes.length;
  return middle > short && full - middle >= 3 ? ["brief", "medium", "full"] : ["brief", "full"];
}

/** The document for one view level, plus the steps the reader opened. */
export function viewDoc(
  doc: GraphDoc,
  level: ViewLevel,
  expanded?: ReadonlySet<NodeId>,
): GraphDoc {
  if (level === "full") return doc;
  const short = briefDoc(doc).nodes.length;
  if (doc.nodes.length - short < MIN_HIDDEN) return doc;
  const target =
    level === "medium" ? short + Math.ceil((doc.nodes.length - short) / 2) : BRIEF_STEPS;
  return briefDoc(doc, { target, expanded });
}

/** `auto` keeps a big tree short and a small tree whole. */
export function isLargeTree(doc: GraphDoc): boolean {
  return doc.nodes.length > 12;
}
