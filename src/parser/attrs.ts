import type { Diagnostic } from "../model/types";
import { pushDiagnostic } from "./diagnostics";

/** Small, dependency-free helpers for quoting, labels and attribute blocks. */

export interface AttrPair {
  key: string;
  value: string;
}

export function isEscapedAt(text: string, index: number): boolean {
  let backslashes = 0;
  for (let cursor = index - 1; cursor >= 0 && text[cursor] === "\\"; cursor--) backslashes++;
  return backslashes % 2 === 1;
}

/** Index of `needle` outside double quotes, or -1. */
export function findUnquoted(text: string, needle: string, from: number = 0): number {
  let inQuote = false;
  for (let index = from; index <= text.length - needle.length; index++) {
    const char = text[index];
    if (char === '"' && !isEscapedAt(text, index)) {
      inQuote = !inQuote;
      continue;
    }
    if (!inQuote && text.startsWith(needle, index)) return index;
  }
  return -1;
}

export function splitOutsideQuotes(text: string, separator: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let inQuote = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"' && !isEscapedAt(text, index)) {
      inQuote = !inQuote;
      continue;
    }
    if (!inQuote && text.startsWith(separator, index)) {
      parts.push(text.slice(start, index));
      index += separator.length - 1;
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

export function unescapeQuoted(text: string): string {
  let output = "";
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "\\" && index + 1 < text.length) {
      const next = text[index + 1];
      if (next === '"' || next === "\\") {
        output += next;
        index++;
        continue;
      }
    }
    output += char;
  }
  return output;
}

export interface UnquoteResult {
  value: string;
  quoted: boolean;
  closed: boolean;
}

/** Strip one pair of matching quotes. Never throws. */
export function stripOuterQuotes(text: string): UnquoteResult {
  if (!text.startsWith('"')) return { value: text, quoted: false, closed: true };
  if (text.length < 2 || !text.endsWith('"') || isEscapedAt(text, text.length - 1)) {
    return { value: text, quoted: true, closed: false };
  }
  return { value: unescapeQuoted(text.slice(1, -1)), quoted: true, closed: true };
}

export function quoteValue(text: string): string {
  return `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export interface TrailingBlock {
  head: string;
  block: string | null;
  index: number;
}

/**
 * Split a `{key: value; ...}` block off the end of a line.
 * A brace inside a quoted value does not close the block.
 */
export function splitTrailingAttrs(text: string): TrailingBlock {
  const trimmed = text.trimEnd();
  if (!trimmed.endsWith("}")) return { head: text, block: null, index: -1 };
  let depth = 0;
  let inQuote = false;
  for (let index = trimmed.length - 1; index >= 0; index--) {
    const char = trimmed[index];
    if (char === '"' && !isEscapedAt(trimmed, index)) {
      inQuote = !inQuote;
      continue;
    }
    if (inQuote) continue;
    if (char === "}") {
      depth++;
    } else if (char === "{") {
      depth--;
      if (depth === 0) {
        const before = index === 0 ? " " : trimmed[index - 1];
        if (index === 0 || /\s/.test(before)) {
          return {
            head: trimmed.slice(0, index).trimEnd(),
            block: trimmed.slice(index + 1, -1),
            index,
          };
        }
        return { head: text, block: null, index: -1 };
      }
    }
  }
  return { head: text, block: null, index: -1 };
}

const ATTR_KEY = /^[A-Za-z][A-Za-z0-9_-]*$/;

export function parseAttrBlock(block: string, line: number, column: number, diagnostics: Diagnostic[]): AttrPair[] {
  const pairs: AttrPair[] = [];
  for (const part of splitOutsideQuotes(block, ";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colon = findUnquoted(trimmed, ":");
    if (colon < 1) {
      pushDiagnostic(diagnostics, "E_ATTR", line, column);
      continue;
    }
    const key = trimmed.slice(0, colon).trim();
    if (!ATTR_KEY.test(key)) {
      pushDiagnostic(diagnostics, "E_ATTR", line, column);
      continue;
    }
    const rawValue = trimmed.slice(colon + 1).trim();
    const unquoted = stripOuterQuotes(rawValue);
    if (!unquoted.closed) pushDiagnostic(diagnostics, "E_ATTR", line, column);
    pairs.push({ key, value: unquoted.value });
  }
  return pairs;
}

export function attrValueNeedsQuotes(value: string): boolean {
  return (
    value === "" ||
    /^\s|\s$/.test(value) ||
    value.startsWith('"') ||
    /[;}]/.test(value) ||
    /[\\"]/.test(value) ||
    /\r|\n/.test(value)
  );
}

/** Canonical `{a: b; c: d}` form. Returns "" for no pairs. */
export function formatAttrBlock(pairs: AttrPair[]): string {
  const parts: string[] = [];
  for (const pair of pairs) {
    if (pair.value === "") continue;
    const value = attrValueNeedsQuotes(pair.value) ? quoteValue(pair.value) : pair.value;
    parts.push(`${pair.key}: ${value}`);
  }
  return parts.length ? `{${parts.join("; ")}}` : "";
}

/** Text that must be quoted to survive either parser. */
export function textNeedsQuotes(text: string): boolean {
  return (
    text === "" ||
    /^\s|\s$/.test(text) ||
    /^["[#{}]/.test(text) ||
    text.startsWith("-->") ||
    /\s-->|\s@|\s\{/.test(text) ||
    /\r|\n/.test(text)
  );
}

export function quoteText(text: string): string {
  return textNeedsQuotes(text) ? quoteValue(text) : text;
}
