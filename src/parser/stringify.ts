import type {
  Diagnostic,
  Format,
  GraphDoc,
  GraphEdge,
  GraphNode,
  IndentStyle,
  NodeId,
} from "../model/types";
import { getStart, maxDepth, parentOf, roots } from "../model/doc";
import type { AttrPair } from "./attrs";
import { attrValueNeedsQuotes, formatAttrBlock, quoteText, quoteValue } from "./attrs";
import { pushDiagnostic } from "./diagnostics";
import { slug } from "./ids";

export interface StringifyOptions {
  /** Write the other format. Defaults to `doc.format`. */
  format?: Format;
  /** Override the indentation style. */
  indent?: IndentStyle;
}

export interface StringifyCheckedResult {
  text: string;
  diagnostics: Diagnostic[];
}

const FRONT_MATTER_ORDER = [
  "title",
  "format",
  "indent",
  "start",
  "theme",
  "direction",
  "locale",
  "motion",
  "brief",
  "loopbacks",
];

const NODE_KEY_ORDER = [
  "note",
  "rule",
  "group",
  "step",
  "class",
  "kind",
  "shape",
  "image",
  "imageAlt",
  "icon",
  "media",
  "imageWidth",
  "imageHeight",
  "x",
  "y",
  "w",
  "h",
];

const EDGE_KEY_ORDER = [
  "edgeIcon",
  "edgeStyle",
  "edgeDash",
  "arrow",
  "width",
  "fromPort",
  "toPort",
  "labelPos",
  "stub",
];

const NODE_KEY_SET = new Set(NODE_KEY_ORDER);

function frontMatterValue(value: string): string {
  if (value === "" || /^\s|\s$/.test(value) || value.startsWith('"') || value.includes(":")) {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return value;
}

function writeFrontMatter(doc: GraphDoc, format: Format, indent: IndentStyle): string {
  const entries: [string, string][] = [];
  for (const key of FRONT_MATTER_ORDER) {
    if (key === "format") {
      if (format === "headings") entries.push(["format", "headings"]);
      continue;
    }
    if (key === "indent") {
      if (indent === "tabs") entries.push(["indent", "tabs"]);
      continue;
    }
    const value = doc.meta[key];
    if (value !== undefined && value !== "") entries.push([key, value]);
  }
  for (const [key, value] of Object.entries(doc.meta)) {
    if (key === "format" || key === "indent") continue;
    if (FRONT_MATTER_ORDER.includes(key)) continue;
    if (value === "") continue;
    entries.push([key, value]);
  }
  if (!entries.length) return "";
  const body = entries.map(([key, value]) => `${key}: ${frontMatterValue(value)}`).join("\n");
  return `---\n${body}\n---\n\n`;
}

/** Only link targets and the start need an @id in the text; children are positional. */
function referencedIds(doc: GraphDoc): Set<NodeId> {
  const ids = new Set<NodeId>();
  for (const edge of doc.edges) {
    if (edge.role !== "child") ids.add(edge.to);
  }
  if (doc.meta.start) ids.add(doc.meta.start);
  return ids;
}

function needsId(node: GraphNode, referenced: Set<NodeId>): boolean {
  if (node.explicitId === true) return true;
  if (referenced.has(node.id)) return true;
  // A hand-built ID that would regenerate differently must be written down.
  return slug(node.text || node.id) !== node.id;
}

function mediaPairs(node: GraphNode): AttrPair[] {
  const pairs: AttrPair[] = [];
  const media = node.media;
  if (!media) return pairs;
  if (media.image) pairs.push({ key: "image", value: media.image });
  if (media.alt !== undefined && media.alt !== "") pairs.push({ key: "imageAlt", value: media.alt });
  if (media.icon) pairs.push({ key: "icon", value: media.icon });
  if (media.position !== "left" || (!media.image && !media.icon)) {
    pairs.push({ key: "media", value: media.position });
  }
  if (media.width !== undefined) pairs.push({ key: "imageWidth", value: String(media.width) });
  if (media.height !== undefined) pairs.push({ key: "imageHeight", value: String(media.height) });
  return pairs;
}

/** Node keys first, then edge keys, then free attributes. */
function nodeAttributePairs(node: GraphNode, incoming: GraphEdge | undefined): AttrPair[] {
  const values: Record<string, string> = {};
  if (node.note !== undefined && node.note !== "") values.note = node.note;
  if (node.rule !== undefined && node.rule !== "") values.rule = node.rule;
  if (node.group !== undefined && node.group !== "") values.group = node.group;
  if (node.step) values.step = String(node.step);
  if (node.classes && node.classes.length) values.class = node.classes.join(" ");
  if (node.kind !== "action" && !(node.kind === "decision" && node.text.endsWith("?"))) {
    values.kind = node.kind;
  }
  if (node.shape) values.shape = node.shape;
  for (const pair of mediaPairs(node)) values[pair.key] = pair.value;
  if (node.pos) {
    values.x = String(node.pos.x);
    values.y = String(node.pos.y);
  }
  if (node.size) {
    values.w = String(node.size.w);
    values.h = String(node.size.h);
  }
  if (incoming) {
    if (incoming.icon) values.edgeIcon = incoming.icon;
    if (incoming.style) values.edgeStyle = incoming.style;
    if (incoming.dash) values.edgeDash = incoming.dash;
    if (incoming.arrow) values.arrow = incoming.arrow;
    if (incoming.width !== undefined) values.width = String(incoming.width);
    if (incoming.stub === true) values.stub = "true";
    if (incoming.ports) {
      values.fromPort = incoming.ports.from;
      values.toPort = incoming.ports.to;
    }
    if (incoming.labelPos !== undefined) values.labelPos = String(incoming.labelPos);
  }

  const pairs: AttrPair[] = [];
  for (const key of NODE_KEY_ORDER) {
    const value = values[key];
    if (value !== undefined && value !== "") pairs.push({ key, value });
  }
  if (incoming) {
    for (const key of EDGE_KEY_ORDER) {
      const value = values[key];
      if (value !== undefined && value !== "") pairs.push({ key, value });
    }
  }

  const written = new Set(pairs.map((pair) => pair.key));
  const extras: Record<string, string> = { ...(node.attrs ?? {}) };
  if (incoming) Object.assign(extras, incoming.attrs ?? {});
  for (const [key, value] of Object.entries(extras)) {
    if (written.has(key) || value === "") continue;
    pairs.push({ key, value });
    written.add(key);
  }
  return pairs;
}

function edgePairs(edge: GraphEdge): AttrPair[] {
  const pairs: AttrPair[] = [];
  if (edge.icon) pairs.push({ key: "edgeIcon", value: edge.icon });
  if (edge.style) pairs.push({ key: "edgeStyle", value: edge.style });
  if (edge.dash) pairs.push({ key: "edgeDash", value: edge.dash });
  if (edge.arrow) pairs.push({ key: "arrow", value: edge.arrow });
  if (edge.width !== undefined) pairs.push({ key: "width", value: String(edge.width) });
  if (edge.ports) {
    pairs.push({ key: "fromPort", value: edge.ports.from });
    pairs.push({ key: "toPort", value: edge.ports.to });
  }
  if (edge.labelPos !== undefined) pairs.push({ key: "labelPos", value: String(edge.labelPos) });
  for (const [key, value] of Object.entries(edge.attrs ?? {})) {
    if (value === "") continue;
    pairs.push({ key, value });
  }
  return pairs;
}

function isSimpleJump(edge: GraphEdge): boolean {
  return !edge.label && edgePairs(edge).length === 0;
}

interface JumpGroup {
  label?: string;
  attrs: string;
  targets: string[];
}

function groupJumps(edges: GraphEdge[]): JumpGroup[] {
  const groups: JumpGroup[] = [];
  for (const edge of edges) {
    const attrs = formatAttrBlock(edgePairs(edge));
    const existing = groups.find(
      (group) => group.label === edge.label && group.attrs === attrs,
    );
    if (existing) {
      existing.targets.push(edge.to);
    } else {
      groups.push({ label: edge.label, attrs, targets: [edge.to] });
    }
  }
  return groups;
}

function jumpLine(group: JumpGroup): string {
  const label = group.label ? `[${group.label}] ` : "";
  const targets = group.targets.map((target) => `@${target}`).join(", ");
  const attrs = group.attrs ? ` ${group.attrs}` : "";
  return `${label}--> ${targets}${attrs}`;
}

function attributeLine(pair: AttrPair): string {
  const value = attrValueNeedsQuotes(pair.value) ? quoteValue(pair.value) : pair.value;
  return `${pair.key} => ${value}`;
}

function labelPrefix(label: string | undefined, attrs: AttrPair[]): string {
  if (!label) return "";
  if (label.includes("]")) {
    attrs.push({ key: "label", value: label });
    return "";
  }
  return `[${label}] `;
}

function childEdgeMap(doc: GraphDoc): Map<NodeId, GraphEdge[]> {
  const map = new Map<NodeId, GraphEdge[]>();
  for (const edge of doc.edges) {
    if (edge.role !== "child") continue;
    const list = map.get(edge.from) ?? [];
    list.push(edge);
    map.set(edge.from, list);
  }
  return map;
}

function linkEdgeMap(doc: GraphDoc): Map<NodeId, GraphEdge[]> {
  const map = new Map<NodeId, GraphEdge[]>();
  for (const edge of doc.edges) {
    if (edge.role === "child") continue;
    const list = map.get(edge.from) ?? [];
    list.push(edge);
    map.set(edge.from, list);
  }
  return map;
}

function rootOf(doc: GraphDoc, id: NodeId): GraphNode | undefined {
  let current = doc.nodes.find((node) => node.id === id);
  const trail = new Set<NodeId>();
  while (current && !trail.has(current.id)) {
    trail.add(current.id);
    const parent = parentOf(doc, current.id);
    if (!parent) return current;
    current = parent;
  }
  return current;
}

function orderedRoots(doc: GraphDoc): GraphNode[] {
  const list = roots(doc);
  const start = getStart(doc);
  if (!start) return list;
  const startRoot = rootOf(doc, start.id);
  if (!startRoot) return list;
  return [startRoot, ...list.filter((node) => node.id !== startRoot.id)];
}

function writeOutline(doc: GraphDoc, options: StringifyOptions): string {
  const indent: IndentStyle = options.indent ?? doc.indent ?? "spaces";
  const unit = indent === "tabs" ? "\t" : "  ";
  const referenced = referencedIds(doc);
  const incoming = new Map<NodeId, GraphEdge>();
  for (const edge of doc.edges) {
    if (edge.role === "child") incoming.set(edge.to, edge);
  }
  const children = childEdgeMap(doc);
  const links = linkEdgeMap(doc);
  const body: string[] = [];
  const visited = new Set<NodeId>();

  const emit = (node: GraphNode, depth: number): void => {
    if (visited.has(node.id)) return;
    visited.add(node.id);

    const edgeIn = incoming.get(node.id);
    const attrs = nodeAttributePairs(node, edgeIn);
    const labelPart = labelPrefix(edgeIn?.label, attrs);
    const text = quoteText(node.text || node.id);
    let line = unit.repeat(depth) + labelPart + text;
    if (needsId(node, referenced)) line += ` @${node.id}`;

    const jumps = links.get(node.id) ?? [];
    const childEdges = children.get(node.id) ?? [];
    const inline =
      childEdges.length === 0 && attrs.length === 0 && jumps.length > 0 && jumps.every(isSimpleJump);
    if (inline) line += ` --> ${jumps.map((edge) => `@${edge.to}`).join(", ")}`;
    if (attrs.length) line += ` ${formatAttrBlock(attrs)}`;
    body.push(line);

    if (!inline && jumps.length) {
      for (const group of groupJumps(jumps)) {
        body.push(unit.repeat(depth + 1) + jumpLine(group));
      }
    }
    for (const edge of childEdges) {
      const child = doc.nodes.find((candidate) => candidate.id === edge.to);
      if (child) emit(child, depth + 1);
    }
  };

  for (const root of orderedRoots(doc)) emit(root, 0);
  for (const node of doc.nodes) {
    if (!visited.has(node.id)) emit(node, 0);
  }

  const text = writeFrontMatter(doc, "outline", indent) + body.join("\n");
  return text.endsWith("\n") || !text ? text : `${text}\n`;
}

function writeHeadings(doc: GraphDoc, options: StringifyOptions): string {
  const indent: IndentStyle = options.indent ?? doc.indent ?? "spaces";
  const referenced = referencedIds(doc);
  const incoming = new Map<NodeId, GraphEdge>();
  for (const edge of doc.edges) {
    if (edge.role === "child") incoming.set(edge.to, edge);
  }
  const children = childEdgeMap(doc);
  const links = linkEdgeMap(doc);
  const body: string[] = [];
  const visited = new Set<NodeId>();

  const emit = (node: GraphNode, depth: number): void => {
    if (visited.has(node.id)) return;
    visited.add(node.id);

    const edgeIn = incoming.get(node.id);
    const attrs = nodeAttributePairs(node, edgeIn);
    const labelPart = labelPrefix(edgeIn?.label, attrs);
    const text = quoteText(node.text || node.id);
    const tagLike = text === (node.text || node.id) && /^[^\s:]+:/.test(text);
    const idPart = needsId(node, referenced) || tagLike ? `${node.id}: ` : "";
    let line = `${"#".repeat(depth)} ${labelPart}${idPart}${text}`;

    const lineAttrs = attrs.filter((pair) => NODE_KEY_SET.has(pair.key));
    const blockAttrs = attrs.filter((pair) => !NODE_KEY_SET.has(pair.key));
    const jumps = links.get(node.id) ?? [];
    const childEdges = children.get(node.id) ?? [];
    const inline =
      childEdges.length === 0 && blockAttrs.length === 0 && jumps.length > 0 && jumps.every(isSimpleJump);
    if (inline) line += ` --> ${jumps.map((edge) => `@${edge.to}`).join(", ")}`;
    if (blockAttrs.length) line += ` ${formatAttrBlock(blockAttrs)}`;
    body.push(line);
    for (const pair of lineAttrs) body.push(attributeLine(pair));

    if (!inline && jumps.length) {
      // A jump line is not Markdown, so it starts at column 0 to stay out of code blocks.
      for (const group of groupJumps(jumps)) body.push(jumpLine(group));
    }
    for (const edge of childEdges) {
      const child = doc.nodes.find((candidate) => candidate.id === edge.to);
      if (child) emit(child, depth + 1);
    }
  };

  for (const root of orderedRoots(doc)) emit(root, 1);
  for (const node of doc.nodes) {
    if (!visited.has(node.id)) emit(node, 1);
  }

  const text = writeFrontMatter(doc, "headings", indent) + body.join("\n");
  return text.endsWith("\n") || !text ? text : `${text}\n`;
}

/**
 * Canonical text for a document. Never throws and never fails on depth:
 * a heading document deeper than six levels is written as an outline.
 */
export function stringifyChecked(
  doc: GraphDoc,
  options: StringifyOptions = {},
): StringifyCheckedResult {
  const format = options.format ?? doc.format ?? "outline";
  const diagnostics: Diagnostic[] = [];
  if (format === "headings") {
    if (maxDepth(doc) > 6) {
      pushDiagnostic(diagnostics, "W_FORMAT_FALLBACK", 1, 1);
      return { text: writeOutline(doc, options), diagnostics };
    }
    return { text: writeHeadings(doc, options), diagnostics };
  }
  return { text: writeOutline(doc, options), diagnostics };
}

export function stringify(doc: GraphDoc, options: StringifyOptions = {}): string {
  return stringifyChecked(doc, options).text;
}
