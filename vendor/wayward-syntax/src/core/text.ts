import type { Node, Problem } from "./types.ts";

export function split(value: string, sign: string): string[] {
  if (!value.includes("\\")) return value.split(sign).map((piece) => piece.trim());
  const out = [""];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "\\") {
      out[out.length - 1]! += value.slice(i, i + 2);
      i++;
    } else if (value.startsWith(sign, i)) {
      out.push("");
      i += sign.length - 1;
    } else out[out.length - 1]! += value[i];
  }
  return out.map((piece) => piece.trim());
}

export const unescape = (value: string): string =>
  value.replace(/\\([\\|#=: .[\]{ns/>@-])/g, (_, sign) => (sign === "n" ? "\n" : sign === "s" ? " " : sign));

export const escape = (value: string): string =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/\n/g, "\\n")
    .replace(/^[ \t]|[ \t]$/g, "\\s");

export const norm = (word: string): string => word.toLowerCase().replace(/[-_ ]/g, "");

export const word = (name: string, thing: { words?: Record<string, string> } | undefined, language: string) =>
  thing?.words?.[language] ?? name;

export const SETTING = /^((?:\\.|[\p{L}\p{N}_\-.[\]$@ ])+?)[ \t]*=>[ \t]?(.*)$/u;

export const node = (name: string, kind: string, level: number, line: number): Node => ({
  name,
  kind,
  level,
  line,
  remarks: [],
  settings: [],
  body: [],
  nodes: [],
});

export const problem = (line: number, why: string, fix: string, level: Problem["level"] = "error"): Problem => ({
  line,
  level,
  why,
  fix,
});
