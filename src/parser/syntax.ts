import type { Diagnostic } from "../model/types";
import type { AttrPair } from "./attrs";
import {
  findUnquoted,
  parseAttrBlock,
  splitTrailingAttrs,
  stripOuterQuotes,
} from "./attrs";
import { pushDiagnostic } from "./diagnostics";
import { canonicalAttrKey } from "./attributes";

const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;

export function isValidId(value: string): boolean {
  return ID_PATTERN.test(value);
}

export interface LineTokens {
  mode: "node" | "jump";
  label?: string;
  text: string;
  id?: string;
  attrs: AttrPair[];
  targets: string[];
  diagnostics: Diagnostic[];
}

interface BodyPart {
  body: string;
  attrs: AttrPair[];
}

/**
 * Take a trailing `{...}` block. When a block starts but never closes, report
 * it and keep the text: a broken file must still show something.
 */
function takeAttrs(text: string, line: number, column: number, diagnostics: Diagnostic[]): BodyPart {
  const trailing = splitTrailingAttrs(text);
  if (trailing.block !== null) {
    return {
      body: trailing.head,
      attrs: parseAttrBlock(trailing.block, line, column + trailing.index, diagnostics),
    };
  }
  if (findUnquoted(text, " {") >= 0) pushDiagnostic(diagnostics, "E_ATTR", line, column);
  return { body: text, attrs: [] };
}

function takeLabel(
  text: string,
  line: number,
  column: number,
  diagnostics: Diagnostic[],
): { label?: string; rest: string } {
  if (!text.startsWith("[")) return { rest: text };
  const close = findUnquoted(text, "]");
  if (close < 0) {
    pushDiagnostic(diagnostics, "E_ATTR", line, column);
    return { rest: text };
  }
  const label = text.slice(1, close).trim();
  return { label: label || undefined, rest: text.slice(close + 1).trimStart() };
}

function takeText(raw: string, line: number, column: number, diagnostics: Diagnostic[]): string {
  const unquoted = stripOuterQuotes(raw);
  if (unquoted.quoted && !unquoted.closed) pushDiagnostic(diagnostics, "E_ATTR", line, column);
  if (unquoted.quoted) return unquoted.value;
  return raw.trim();
}

/**
 * A heading attribute line: `key => value`. Only known keys become attributes,
 * so prose that happens to contain `=>` stays prose. The key is case-insensitive.
 */
export function parseAttrLine(
  content: string,
  line: number,
  column: number,
  diagnostics: Diagnostic[],
): AttrPair | undefined {
  const trimmed = content.trim();
  const at = findUnquoted(trimmed, "=>");
  if (at < 1) return undefined;
  const rawKey = trimmed.slice(0, at).trim();
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(rawKey)) return undefined;
  const key = canonicalAttrKey(rawKey);
  if (!key) return undefined;
  const unquoted = stripOuterQuotes(trimmed.slice(at + 2).trim());
  if (!unquoted.closed) pushDiagnostic(diagnostics, "E_ATTR", line, column);
  return { key, value: unquoted.value };
}

function parseTargets(
  part: string,
  line: number,
  column: number,
  diagnostics: Diagnostic[],
): string[] {
  const targets: string[] = [];
  for (const piece of part.split(",")) {
    const trimmed = piece.trim();
    if (!trimmed) continue;
    if (!trimmed.startsWith("@")) {
      pushDiagnostic(diagnostics, "E_UNKNOWN_REF", line, column, { target: trimmed, suggestions: "" });
      continue;
    }
    const id = trimmed.slice(1).trim();
    if (!isValidId(id)) {
      pushDiagnostic(diagnostics, "E_UNKNOWN_REF", line, column, { target: trimmed, suggestions: "" });
      continue;
    }
    if (!targets.includes(id)) targets.push(id);
  }
  return targets;
}

interface NodeBody {
  text: string;
  id?: string;
  targets: string[];
  attrs: AttrPair[];
}

/**
 * Parse the part after an optional label and tag:
 * `text [@id] [{attrs}] [--> targets]`.
 * Attributes may sit before the id, before the jump or after the jump; all of
 * them describe the node and its incoming edge, so they are merged.
 */
function parseNodeBody(
  body: string,
  line: number,
  column: number,
  diagnostics: Diagnostic[],
): NodeBody {
  let head = body;
  let tail = "";
  const jumpAt = findUnquoted(body, " -->");
  if (jumpAt >= 0) {
    head = body.slice(0, jumpAt);
    tail = body.slice(jumpAt + 4);
  }

  const headPart = takeAttrs(head, line, column, diagnostics);
  head = headPart.body;

  let id: string | undefined;
  let textPart = head;
  let afterId = "";
  const idAt = findUnquoted(head, " @");
  if (idAt >= 0) {
    textPart = head.slice(0, idAt);
    const idPart = head.slice(idAt);
    const match = /^ @(\S+)/.exec(idPart);
    if (match && isValidId(match[1])) {
      id = match[1];
      afterId = idPart.slice(match[0].length);
    } else {
      pushDiagnostic(diagnostics, "E_ATTR", line, column);
      afterId = idPart.replace(/^ @\S*/, "");
    }
  }

  const textPartAttrs = takeAttrs(textPart, line, column, diagnostics);
  if (textPartAttrs.body !== textPart) textPart = textPartAttrs.body;

  const afterIdPart = takeAttrs(afterId.trimStart(), line, column, diagnostics);
  if (afterIdPart.body.trim()) pushDiagnostic(diagnostics, "E_ATTR", line, column);

  const tailPart = takeAttrs(tail, line, column, diagnostics);
  const targetText = tailPart.body;
  let targets: string[] = [];
  if (targetText.trim()) {
    targets = parseTargets(targetText, line, column, diagnostics);
    if (!targets.length) pushDiagnostic(diagnostics, "E_ATTR", line, column);
  }

  return {
    text: takeText(textPart, line, column, diagnostics),
    id,
    targets,
    attrs: [...headPart.attrs, ...textPartAttrs.attrs, ...afterIdPart.attrs, ...tailPart.attrs],
  };
}

/** One outline line: a node, or a jump line when only a label comes before `-->`. */
export function parseOutlineTokens(content: string, line: number, column: number): LineTokens {
  const diagnostics: Diagnostic[] = [];
  const withAttrs = takeAttrs(content, line, column, diagnostics);
  const labelled = takeLabel(withAttrs.body, line, column, diagnostics);
  const rest = labelled.rest;

  if (rest.startsWith("-->")) {
    const targets = parseTargets(rest.slice(3), line, column, diagnostics);
    if (!targets.length) pushDiagnostic(diagnostics, "E_ATTR", line, column);
    return {
      mode: "jump",
      label: labelled.label,
      text: "",
      attrs: withAttrs.attrs,
      targets,
      diagnostics,
    };
  }

  const body = parseNodeBody(rest, line, column, diagnostics);
  if (!body.text) pushDiagnostic(diagnostics, "E_EMPTY_TEXT", line, column);
  return {
    mode: "node",
    label: labelled.label,
    text: body.text,
    id: body.id,
    attrs: [...withAttrs.attrs, ...body.attrs],
    targets: body.targets,
    diagnostics,
  };
}

export interface HeadingLine {
  level: number;
  tokens: LineTokens;
}

/** ATX heading only: one or more `#`, then a space. */
export function parseHeadingLine(content: string, line: number): HeadingLine | null {
  const match = /^(#+)[ \t]+(.*)$/.exec(content);
  if (!match) return null;
  const rawLevel = match[1].length;
  const level = Math.min(rawLevel, 6);
  const diagnostics: Diagnostic[] = [];
  if (rawLevel > 6) pushDiagnostic(diagnostics, "E_HEADING_DEPTH", line, 1);
  const column = match[1].length + 2;

  const labelled = takeLabel(match[2], line, column, diagnostics);
  let body = labelled.rest;
  let id: string | undefined;

  if (!body.startsWith('"')) {
    const tag = /^([^\s:]+):[ \t]*/.exec(body);
    if (tag) {
      if (isValidId(tag[1])) {
        id = tag[1];
        body = body.slice(tag[0].length);
      } else {
        pushDiagnostic(diagnostics, "W_BAD_TAG", line, column, { tag: tag[1] });
      }
    }
  }

  const parsed = parseNodeBody(body, line, column, diagnostics);
  if (!parsed.text) pushDiagnostic(diagnostics, "E_EMPTY_TEXT", line, column);

  return {
    level,
    tokens: {
      mode: "node",
      label: labelled.label,
      text: parsed.text,
      id: id ?? parsed.id,
      attrs: parsed.attrs,
      targets: parsed.targets,
      diagnostics,
    },
  };
}

/** A `-->` line, with an optional label, in heading mode. */
export function isJumpLine(content: string): boolean {
  const trimmed = content.trimStart();
  if (trimmed.startsWith("-->")) return true;
  const label = /^\[[^\]]*\]\s*/.exec(trimmed);
  return !!label && trimmed.slice(label[0].length).startsWith("-->");
}

export function parseJumpTokens(content: string, line: number, column: number): LineTokens {
  const diagnostics: Diagnostic[] = [];
  const withAttrs = takeAttrs(content, line, column, diagnostics);
  const labelled = takeLabel(withAttrs.body, line, column, diagnostics);
  const rest = labelled.rest;
  let targets: string[] = [];
  if (rest.startsWith("-->")) {
    targets = parseTargets(rest.slice(3), line, column, diagnostics);
  }
  if (!targets.length) pushDiagnostic(diagnostics, "E_ATTR", line, column);
  return {
    mode: "jump",
    label: labelled.label,
    text: "",
    attrs: withAttrs.attrs,
    targets,
    diagnostics,
  };
}
