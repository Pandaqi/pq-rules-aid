/**
 * Pure, immutable document operations. Every function returns a new document
 * and never mutates its input, so the editor's undo stack can keep snapshots
 * by reference. No DOM, no parser, no layout.
 */
import type {
  GraphDoc,
  GraphEdge,
  GraphNode,
  Media,
  NodeId,
} from "./types";

const MAX_ID = 32;

export interface AddNodeInput {
  parentId?: NodeId;
  text: string;
  kind?: string;
}

export interface NodePatch {
  text?: string;
  note?: string | null;
  kind?: string;
  shape?: string | null;
  classes?: string[] | null;
  rule?: string | null;
  group?: string | null;
  media?: Media | null;
  /** The order number on the step, or null to remove it. */
  step?: number | null;
}

export interface EdgePatch {
  label?: string | null;
  icon?: string | null;
  style?: GraphEdge["style"] | null;
  dash?: GraphEdge["dash"] | null;
  arrow?: GraphEdge["arrow"] | null;
  width?: number | null;
  ports?: GraphEdge["ports"] | null;
  labelPos?: number | null;
}

function cloneDoc(doc: GraphDoc): GraphDoc {
  const next: GraphDoc = {
    meta: { ...doc.meta },
    nodes: doc.nodes.map((node) => ({
      ...node,
      classes: node.classes ? [...node.classes] : undefined,
      media: node.media ? { ...node.media } : undefined,
      pos: node.pos ? { ...node.pos } : undefined,
      size: node.size ? { ...node.size } : undefined,
      attrs: node.attrs ? { ...node.attrs } : undefined,
    })),
    edges: doc.edges.map((edge) => ({
      ...edge,
      ports: edge.ports ? { ...edge.ports } : undefined,
      attrs: edge.attrs ? { ...edge.attrs } : undefined,
    })),
  };
  if (doc.format) next.format = doc.format;
  if (doc.indent) next.indent = doc.indent;
  return next;
}

function edgeIdFor(doc: GraphDoc, from: NodeId, to: NodeId): string {
  const base = `${from}->${to}`;
  let index = 0;
  const taken = new Set(doc.edges.map((edge) => edge.id));
  while (taken.has(`${base}:${index}`)) index++;
  return `${base}:${index}`;
}

/** Reassign stable in-memory ids after an edge change. */
function reindex(doc: GraphDoc): GraphDoc {
  const counts = new Map<string, number>();
  for (const edge of doc.edges) {
    const base = `${edge.from}->${edge.to}`;
    const index = counts.get(base) ?? 0;
    counts.set(base, index + 1);
    edge.id = `${base}:${index}`;
  }
  return doc;
}

/** A readable auto ID from the text, never longer than the format allows. */
export function readableId(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_ID)
    .replace(/-+$/g, "");
  return slug || "node";
}

export function uniqueNodeId(doc: GraphDoc, text: string): string {
  const base = readableId(text);
  const taken = new Set(doc.nodes.map((node) => node.id));
  if (!taken.has(base)) return base;
  const stem = base.slice(0, MAX_ID - 2);
  let index = 2;
  while (taken.has(`${stem}-${index}`)) index++;
  return `${stem}-${index}`;
}

export function findNode(doc: GraphDoc, id: NodeId): GraphNode | undefined {
  return doc.nodes.find((node) => node.id === id);
}

function validKind(value: string): string | undefined {
  const kind = value.trim().toLowerCase();
  return /^[a-z][a-z0-9-]{0,23}$/.test(kind) ? kind : undefined;
}

function clean(value: string | null | undefined): string | undefined {
  if (value == null) return undefined;
  const text = value.trim();
  return text ? text : undefined;
}

export function addNode(
  doc: GraphDoc,
  input: AddNodeInput,
): { doc: GraphDoc; id: NodeId } {
  const next = cloneDoc(doc);
  const text = input.text.trim() || "New step";
  const id = uniqueNodeId(next, text);
  const kind =
    validKind(input.kind ?? "") ?? (text.trim().endsWith("?") ? "decision" : "action");
  const node: GraphNode = { id, text, kind, explicitId: false };
  const parentId = input.parentId && findNode(next, input.parentId) ? input.parentId : undefined;
  if (parentId) {
    const children = next.edges
      .filter((edge) => edge.role === "child" && edge.from === parentId)
      .map((edge) => edge.to);
    const lastChild = children[children.length - 1];
    const index = lastChild
      ? next.nodes.findIndex((candidate) => candidate.id === lastChild) + 1
      : next.nodes.findIndex((candidate) => candidate.id === parentId) + 1;
    next.nodes.splice(index > 0 ? index : next.nodes.length, 0, node);
    next.edges.push({
      id: `${parentId}->${id}:0`,
      from: parentId,
      to: id,
      role: "child",
    });
  } else {
    next.nodes.push(node);
    if (!next.meta.start) next.meta.start = id;
  }
  return { doc: reindex(next), id };
}

export function updateNode(doc: GraphDoc, id: NodeId, patch: NodePatch): GraphDoc {
  const next = cloneDoc(doc);
  const node = findNode(next, id);
  if (!node) return doc;
  if (patch.text !== undefined) {
    const text = patch.text.trim();
    if (text) node.text = text;
  }
  if (patch.note !== undefined) {
    node.note = clean(patch.note);
    if (!node.note) delete node.note;
  }
  if (patch.kind !== undefined) {
    const kind = validKind(patch.kind);
    if (kind) node.kind = kind;
  }
  if (patch.shape !== undefined) {
    if (patch.shape && patch.shape.trim()) node.shape = patch.shape.trim();
    else delete node.shape;
  }
  if (patch.classes !== undefined) {
    if (patch.classes && patch.classes.length) node.classes = [...patch.classes];
    else delete node.classes;
  }
  if (patch.rule !== undefined) {
    node.rule = clean(patch.rule);
    if (!node.rule) delete node.rule;
  }
  if (patch.group !== undefined) {
    node.group = clean(patch.group);
    if (!node.group) delete node.group;
  }
  if (patch.step !== undefined) {
    if (patch.step && patch.step > 0) node.step = Math.floor(patch.step);
    else {
      delete node.step;
      delete node.attrs?.step;
    }
  }
  if (patch.media !== undefined) {
    if (patch.media) node.media = { ...patch.media };
    else delete node.media;
  }
  return next;
}

/** Remove a node and its edges. Its children become roots, so no text is lost. */
export function removeNode(doc: GraphDoc, id: NodeId): GraphDoc {
  if (!findNode(doc, id)) return doc;
  const next = cloneDoc(doc);
  next.nodes = next.nodes.filter((node) => node.id !== id);
  next.edges = next.edges.filter(
    (edge) =>
      edge.from !== id &&
      edge.to !== id &&
      // A child of the removed node becomes a root.
      !(edge.role === "child" && edge.to === id),
  );
  if (next.meta.start === id) delete next.meta.start;
  return reindex(next);
}

export function addEdge(
  doc: GraphDoc,
  from: NodeId,
  to: NodeId,
  label?: string,
): { doc: GraphDoc; id?: string; added: boolean } {
  if (!findNode(doc, from) || !findNode(doc, to)) return { doc, added: false };
  if (doc.edges.some((edge) => edge.from === from && edge.to === to)) {
    return { doc, added: false };
  }
  const next = cloneDoc(doc);
  const edge: GraphEdge = {
    id: edgeIdFor(next, from, to),
    from,
    to,
    role: "link",
  };
  const text = label?.trim();
  if (text) edge.label = text;
  next.edges.push(edge);
  return { doc: reindex(next), id: edge.id, added: true };
}

export function removeEdge(doc: GraphDoc, from: NodeId, to: NodeId): GraphDoc {
  if (!doc.edges.some((edge) => edge.from === from && edge.to === to)) return doc;
  const next = cloneDoc(doc);
  next.edges = next.edges.filter((edge) => !(edge.from === from && edge.to === to));
  return reindex(next);
}

export function updateEdge(
  doc: GraphDoc,
  from: NodeId,
  to: NodeId,
  patch: EdgePatch,
): GraphDoc {
  const next = cloneDoc(doc);
  const edge = next.edges.find((candidate) => candidate.from === from && candidate.to === to);
  if (!edge) return doc;
  if (patch.label !== undefined) {
    edge.label = clean(patch.label);
    if (!edge.label) delete edge.label;
  }
  if (patch.icon !== undefined) {
    edge.icon = clean(patch.icon);
    if (!edge.icon) delete edge.icon;
  }
  if (patch.style !== undefined) {
    if (patch.style) edge.style = patch.style;
    else delete edge.style;
  }
  if (patch.dash !== undefined) {
    if (patch.dash) edge.dash = patch.dash;
    else delete edge.dash;
  }
  if (patch.arrow !== undefined) {
    if (patch.arrow) edge.arrow = patch.arrow;
    else delete edge.arrow;
  }
  if (patch.width !== undefined) {
    if (patch.width == null) delete edge.width;
    else edge.width = Math.min(8, Math.max(1, Math.round(patch.width)));
  }
  if (patch.ports !== undefined) {
    if (patch.ports) edge.ports = { ...patch.ports };
    else delete edge.ports;
  }
  if (patch.labelPos !== undefined) {
    if (patch.labelPos == null) delete edge.labelPos;
    else edge.labelPos = Math.min(1, Math.max(0, patch.labelPos));
  }
  return next;
}

/** Pin a node to a center, or unpin it with `null`. */
export function moveNode(
  doc: GraphDoc,
  id: NodeId,
  pos: { x: number; y: number } | null,
): GraphDoc {
  const next = cloneDoc(doc);
  const node = findNode(next, id);
  if (!node) return doc;
  if (pos) node.pos = { x: Math.round(pos.x), y: Math.round(pos.y) };
  else delete node.pos;
  return next;
}

/** Set a manual size, or return to automatic sizing with `null`. */
export function resizeNode(
  doc: GraphDoc,
  id: NodeId,
  size: { w: number; h: number } | null,
): GraphDoc {
  const next = cloneDoc(doc);
  const node = findNode(next, id);
  if (!node) return doc;
  if (size) {
    node.size = {
      w: Math.min(800, Math.max(40, Math.round(size.w))),
      h: Math.min(800, Math.max(40, Math.round(size.h))),
    };
  } else {
    delete node.size;
  }
  return next;
}

export function setStart(doc: GraphDoc, id: NodeId): GraphDoc {
  if (!findNode(doc, id)) return doc;
  const next = cloneDoc(doc);
  next.meta.start = id;
  return next;
}

export function setMeta(doc: GraphDoc, key: string, value: string | null): GraphDoc {
  const next = cloneDoc(doc);
  const name = key.trim();
  if (!name) return doc;
  if (value == null || !value.trim()) delete next.meta[name];
  else next.meta[name] = value.trim();
  return next;
}

/** Keep the source format when an edit changes it. */
export function setDocFormat(doc: GraphDoc, format: GraphDoc["format"]): GraphDoc {
  const next = cloneDoc(doc);
  if (format) next.format = format;
  else delete next.format;
  return next;
}
