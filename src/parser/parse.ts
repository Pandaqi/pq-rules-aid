import type {
  Diagnostic,
  Format,
  GraphDoc,
  GraphEdge,
  GraphNode,
  IndentStyle,
  ParseResult,
} from "../model/types";
import { emptyDoc } from "../model/types";
import { getStart, pathFromStart } from "../model/doc";
import type { SourceLine } from "./normalize";
import {
  TAB_WIDTH,
  CommentScanner,
  commonIndent,
  detectIndentStyle,
  normalizeText,
} from "./normalize";
import { readFrontMatter } from "./frontmatter";
import type { ParsedEdgeAttrs, ParsedNodeAttrs } from "./attributes";
import { edgeAttrsRecord, emptyEdgeAttrs, parseEdgeAttrs, parseNodeAttrs } from "./attributes";
import type { LineTokens } from "./syntax";
import {
  isJumpLine,
  parseAttrLine,
  parseHeadingLine,
  parseJumpTokens,
  parseOutlineTokens,
} from "./syntax";
import type { AttrPair } from "./attrs";
import { pushDiagnostic } from "./diagnostics";
import { slug, uniqueId } from "./ids";
import { chainSteps, openEnds } from "./steps";

export interface ParseOptions {
  /** Overrides the front matter and the file extension. */
  format?: Format;
  /** `.ruletree.md` implies the heading format. */
  filename?: string;
  tabWidth?: number;
}

interface RawLink {
  targets: string[];
  label?: string;
  edge: ParsedEdgeAttrs;
  line: number;
  column: number;
}

interface RawNode {
  id: string;
  rawId?: string;
  explicit: boolean;
  text: string;
  kind: string;
  label?: string;
  attrs: ParsedNodeAttrs;
  attrPairs: AttrPair[];
  links: RawLink[];
  parent: RawNode | null;
  step?: number;
  line: number;
  column: number;
}

function makeRaw(
  tokens: LineTokens,
  parent: RawNode | null,
  line: number,
  column: number,
): RawNode {
  let text = tokens.text;
  if (!text) text = tokens.id ?? "untitled";
  const raw: RawNode = {
    id: "",
    explicit: !!tokens.id,
    text,
    kind: text.endsWith("?") ? "decision" : "action",
    attrs: { extra: {}, edge: emptyEdgeAttrs() },
    attrPairs: [...tokens.attrs],
    links: [],
    parent,
    line,
    column,
  };
  if (tokens.id) raw.rawId = tokens.id;
  if (tokens.label) raw.label = tokens.label;
  if (tokens.targets.length) {
    raw.links.push({ targets: tokens.targets, edge: emptyEdgeAttrs(), line, column });
  }
  return raw;
}

function buildOutline(
  lines: SourceLine[],
  startIndex: number,
  minIndent: number,
  diagnostics: Diagnostic[],
): RawNode[] {
  const raws: RawNode[] = [];
  const stack: { indent: number; node: RawNode }[] = [];
  const comments = new CommentScanner();

  for (let index = startIndex; index < lines.length; index++) {
    const line = lines[index];
    if (comments.skip(line.content)) continue;
    if (line.content.trim() === "") continue;
    const indent = Math.max(0, line.indent - minIndent);
    const column = line.indent + 1;
    const tokens = parseOutlineTokens(line.content, line.number, column);
    diagnostics.push(...tokens.diagnostics);

    const wasDeeper = stack.length > 0 && stack[stack.length - 1].indent > indent;
    if (wasDeeper && indent !== 0 && !stack.some((entry) => entry.indent === indent)) {
      pushDiagnostic(diagnostics, "E_INDENT", line.number, column);
    }
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack.length ? stack[stack.length - 1].node : null;

    if (tokens.mode === "jump") {
      if (!parent) {
        pushDiagnostic(diagnostics, "E_JUMP_NO_PARENT", line.number, column);
        continue;
      }
      parent.links.push({
        targets: tokens.targets,
        label: tokens.label,
        edge: parseEdgeAttrs(tokens.attrs, { line: line.number, column, diagnostics }),
        line: line.number,
        column,
      });
      continue;
    }

    const raw = makeRaw(tokens, parent, line.number, column);
    raws.push(raw);
    stack.push({ indent, node: raw });
  }
  return raws;
}

function buildHeadings(
  lines: SourceLine[],
  startIndex: number,
  diagnostics: Diagnostic[],
): RawNode[] {
  const raws: RawNode[] = [];
  const stack: { level: number; node: RawNode }[] = [];
  const comments = new CommentScanner();
  let lastNode: RawNode | null = null;
  let lastLevel = 0;

  for (let index = startIndex; index < lines.length; index++) {
    const line = lines[index];
    if (comments.skip(line.content)) continue;
    if (line.content.trim() === "") continue;
    const column = line.indent + 1;

    const heading = parseHeadingLine(line.content, line.number);
    if (heading) {
      diagnostics.push(...heading.tokens.diagnostics);
      if (lastLevel > 0 && heading.level > lastLevel + 1) {
        pushDiagnostic(diagnostics, "W_HEADING_SKIP", line.number, column, {
          count: heading.level - lastLevel - 1,
        });
      }
      while (stack.length && stack[stack.length - 1].level >= heading.level) stack.pop();
      const parent = stack.length ? stack[stack.length - 1].node : null;
      const raw = makeRaw(heading.tokens, parent, line.number, column);
      raws.push(raw);
      stack.push({ level: heading.level, node: raw });
      lastNode = raw;
      lastLevel = heading.level;
      continue;
    }

    if (isJumpLine(line.content)) {
      const tokens = parseJumpTokens(line.content, line.number, column);
      diagnostics.push(...tokens.diagnostics);
      if (!lastNode) {
        pushDiagnostic(diagnostics, "E_JUMP_NO_PARENT", line.number, column);
        continue;
      }
      lastNode.links.push({
        targets: tokens.targets,
        label: tokens.label,
        edge: parseEdgeAttrs(tokens.attrs, { line: line.number, column, diagnostics }),
        line: line.number,
        column,
      });
      continue;
    }

    const attr = parseAttrLine(line.content, line.number, column, diagnostics);
    if (attr && lastNode) lastNode.attrPairs.push(attr);
  }
  return raws;
}

/** Explicit IDs first, then automatic IDs. A later explicit ID never loses to an auto ID. */
function finalizeAttrs(raws: RawNode[], diagnostics: Diagnostic[]): void {
  for (const raw of raws) {
    raw.attrs = parseNodeAttrs(raw.attrPairs, {
      line: raw.line,
      column: raw.column,
      diagnostics,
    });
    raw.kind = raw.attrs.kind ?? (raw.text.endsWith("?") ? "decision" : "action");
  }
}

function assignIds(raws: RawNode[], diagnostics: Diagnostic[]): void {
  const used = new Set<string>();
  for (const raw of raws) {
    if (!raw.rawId) continue;
    if (used.has(raw.rawId)) {
      pushDiagnostic(diagnostics, "E_DUP_ID", raw.line, raw.column, { id: raw.rawId });
      raw.rawId = undefined;
      raw.explicit = false;
    } else {
      used.add(raw.rawId);
    }
  }
  for (const raw of raws) {
    if (raw.rawId) {
      raw.id = raw.rawId;
    } else {
      raw.id = uniqueId(slug(raw.text), used);
      used.add(raw.id);
    }
  }
}

function buildNodes(raws: RawNode[]): { nodes: GraphNode[]; byId: Map<string, GraphNode> } {
  const nodes: GraphNode[] = [];
  const byId = new Map<string, GraphNode>();

  for (const raw of raws) {
    const node: GraphNode = { id: raw.id, text: raw.text, kind: raw.kind, line: raw.line };
    if (raw.explicit) node.explicitId = true;
    if (raw.attrs.note !== undefined) node.note = raw.attrs.note;
    if (raw.attrs.rule !== undefined) node.rule = raw.attrs.rule;
    if (raw.attrs.group !== undefined) node.group = raw.attrs.group;
    if (raw.attrs.classes && raw.attrs.classes.length) node.classes = raw.attrs.classes;
    if (raw.attrs.shape) node.shape = raw.attrs.shape;
    if (raw.attrs.media) node.media = raw.attrs.media;
    if (raw.attrs.pos) node.pos = raw.attrs.pos;
    const step = raw.step ?? raw.attrs.step;
    if (step) node.step = step;
    if (raw.attrs.size) node.size = raw.attrs.size;

    const extra: Record<string, string> = { ...raw.attrs.extra };
    if (!raw.parent) {
      Object.assign(extra, raw.attrs.edge.extra, edgeAttrsRecord(raw.attrs.edge));
      if (raw.label) extra.label = raw.label;
    }
    if (Object.keys(extra).length) node.attrs = extra;

    byId.set(node.id, node);
    nodes.push(node);
  }
  return { nodes, byId };
}

function suggest(target: string, ids: string[]): string {
  const wanted = target.replace(/^@/, "").toLowerCase();
  const matches = ids
    .filter((id) => {
      const lower = id.toLowerCase();
      return lower !== wanted && (lower.startsWith(wanted) || lower.includes(wanted));
    })
    .slice(0, 3);
  return matches.length ? ` Did you mean @${matches.join(", @")}?` : "";
}

/**
 * Child edges first, then link edges. An explicit link from a parent to its own
 * child must not replace the child edge: the tree structure wins.
 */
function addEdges(
  raws: RawNode[],
  byId: Map<string, GraphNode>,
  diagnostics: Diagnostic[],
): GraphEdge[] {
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const pairCounts = new Map<string, number>();
  const ids = [...byId.keys()];

  const add = (
    from: string,
    to: string,
    role: "child" | "link",
    label: string | undefined,
    edge: ParsedEdgeAttrs,
    line: number,
    column: number,
  ): void => {
    const pair = `${from}->${to}`;
    if (seen.has(pair)) {
      pushDiagnostic(diagnostics, "W_DUP_EDGE", line, column, { from, to });
      return;
    }
    seen.add(pair);
    const count = pairCounts.get(pair) ?? 0;
    pairCounts.set(pair, count + 1);

    const result: GraphEdge = { id: `${pair}:${count}`, from, to, role, line };
    if (label) result.label = label;
    if (edge.icon !== undefined) result.icon = edge.icon;
    if (edge.style !== undefined) result.style = edge.style;
    if (edge.dash !== undefined) result.dash = edge.dash;
    if (edge.arrow !== undefined) result.arrow = edge.arrow;
    if (edge.width !== undefined) result.width = edge.width;
    if (edge.ports !== undefined) result.ports = edge.ports;
    if (edge.labelPos !== undefined) result.labelPos = edge.labelPos;
    if (edge.stub !== undefined) result.stub = edge.stub;
    if (Object.keys(edge.extra).length) result.attrs = { ...edge.extra };
    edges.push(result);
  };

  for (const raw of raws) {
    if (!raw.parent) continue;
    if (raw.label && raw.attrs.edge.label) {
      pushDiagnostic(diagnostics, "W_DUP_LABEL", raw.line, raw.column);
    }
    add(
      raw.parent.id,
      raw.id,
      "child",
      raw.label ?? raw.attrs.edge.label,
      raw.attrs.edge,
      raw.line,
      raw.column,
    );
  }

  for (const raw of raws) {
    for (const link of raw.links) {
      const label = link.label ?? link.edge.label;
      if (link.label && link.edge.label) {
        pushDiagnostic(diagnostics, "W_DUP_LABEL", link.line, link.column);
      }
      for (const target of link.targets) {
        if (!byId.has(target)) {
          pushDiagnostic(diagnostics, "E_UNKNOWN_REF", link.line, link.column, {
            target,
            suggestions: suggest(target, ids),
          });
          continue;
        }
        add(raw.id, target, "link", label, link.edge, link.line, link.column);
      }
    }
  }
  return edges;
}

function validateDoc(doc: GraphDoc, diagnostics: Diagnostic[]): void {
  const start = getStart(doc);
  if (start) {
    const reachable = new Set(pathFromStart(doc));
    for (const node of doc.nodes) {
      if (!reachable.has(node.id)) {
        pushDiagnostic(diagnostics, "W_UNREACHABLE", node.line ?? 1, 1, undefined, node.id);
      }
    }
  }
  for (const node of doc.nodes) {
    if (node.kind === "decision" && !doc.edges.some((edge) => edge.from === node.id)) {
      pushDiagnostic(diagnostics, "W_NO_OUTCOMES", node.line ?? 1, 1, undefined, node.id);
    }
  }
}

/** Fill the document in place, so a later failure still returns the parsed nodes. */
function fillDoc(doc: GraphDoc, raws: RawNode[], diagnostics: Diagnostic[]): void {
  const chains = chainSteps(raws);
  finalizeAttrs(raws, diagnostics);
  assignIds(raws, diagnostics);
  for (const chain of chains) {
    for (const end of openEnds(raws, chain)) {
      end.links.push({ targets: [chain.next.id], edge: emptyEdgeAttrs(), line: end.line, column: end.column });
    }
  }
  const { nodes, byId } = buildNodes(raws);
  doc.nodes = nodes;
  doc.edges = addEdges(raws, byId, diagnostics);
  validateDoc(doc, diagnostics);
}

/**
 * Parse `.ruletree` or `.ruletree.md` text. Never throws on user text.
 * The default format is an indented outline; `format: headings` or the
 * `.ruletree.md` file name selects Markdown headings.
 */
export function parse(text: string, options: ParseOptions = {}): ParseResult {
  const tabWidth = options.tabWidth ?? TAB_WIDTH;
  const diagnostics: Diagnostic[] = [];
  const doc: GraphDoc = emptyDoc();

  try {
    const lines = normalizeText(text, tabWidth);
    const front = readFrontMatter(lines);
    diagnostics.push(...front.diagnostics);
    doc.meta = front.meta;

    let format: Format;
    if (options.format) {
      format = options.format;
    } else if (front.formatInvalid) {
      format = "outline";
    } else if (front.format) {
      format = front.format;
    } else if (options.filename && /\.(ruletree|rulesaid)\.md$/i.test(options.filename)) {
      format = "headings";
    } else {
      format = "outline";
    }

    const indent: IndentStyle =
      front.indent ?? detectIndentStyle(lines.slice(front.startIndex));
    const minIndent = format === "outline" ? commonIndent(lines, front.startIndex) : 0;
    doc.format = format;
    doc.indent = indent;

    const raws =
      format === "headings"
        ? buildHeadings(lines, front.startIndex, diagnostics)
        : buildOutline(lines, front.startIndex, minIndent, diagnostics);

    fillDoc(doc, raws, diagnostics);

    if (doc.meta.start && !doc.nodes.some((node) => node.id === doc.meta.start)) {
      pushDiagnostic(diagnostics, "E_START", front.keyLines.start ?? 1, 1, { id: doc.meta.start });
    }
  } catch {
    pushDiagnostic(diagnostics, "E_INTERNAL", 1, 1);
  }

  return { doc, diagnostics };
}
