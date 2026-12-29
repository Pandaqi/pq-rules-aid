import type { Node, Setting } from "../../../core/types.ts";
import { blockEnd, find, ownEnd, runs, settingStart, titled, trimmed } from "./blocks.ts";

export interface Source {
  lines: string[];
  tree: Node;
}

const blank = (line: string | undefined) => !line?.trim();

function extent(lines: string[], setting: Setting): [number, number] {
  const start = setting.line - 1;
  const first = lines[start]!;
  const long = first.startsWith("####");
  const open = long || /(=>|^[\w-]+:)[ \t]*$/.test(first);
  let end = start + 1;
  const inside = (line: string) => (long ? !/^#{1,4}[ \t]+\S/.test(line) : /^\s/.test(line) || !line);
  while (open && end < lines.length && inside(lines[end]!)) end++;
  return [start, Math.max(start + 1, trimmed(lines, end))];
}

function rewrite(old: string[], value: string, front: boolean): string[] {
  const first = old[0]!;
  const parts = value.split("\n");
  const indent = /^\s*/.exec(old.slice(1).find((line) => line.trim()) ?? "")![0];
  if (first.startsWith("####")) return [first, ...parts.map((line) => (line ? indent + line : ""))];
  const prefix = (front ? /^[\w-]+:[ \t]*/ : /^.*?=>[ \t]*/).exec(first)![0];
  if (parts.length > 1) return [prefix.trimEnd(), ...parts.map((line) => (line ? (indent || "  ") + line : ""))];
  const listed = front && first.slice(prefix.length).startsWith("[");
  const shown = listed ? `[${value.split(" | ").join(", ")}]` : value;
  return [(/\s$/.test(prefix) ? prefix : `${prefix} `) + shown];
}

export function setValue({ lines, tree }: Source, path: string, key: string, value: string, many: boolean): string[] {
  const node = find(tree, path)!;
  const front = !!tree.front && node === tree;
  const found = node.settings.filter((s) => s.key === key);
  const out = [...lines];
  if (!found.length) {
    if (!value) return out;
    const parts = value.split("\n");
    const sign = front ? ":" : " =>";
    const added = parts.length > 1 ? [`${key}${sign}`, ...parts.map((line) => `  ${line}`)] : [`${key}${sign} ${value}`];
    const short = node.settings.filter((s) => !lines[s.line - 1]!.startsWith("####"));
    const at = short.length ? Math.max(...short.map((s) => extent(lines, s)[1])) : settingStart(lines, tree, node);
    out.splice(at, 0, ...added);
    return out;
  }
  const target = many ? found[0]! : found.at(-1)!;
  const gone = !value ? found : many ? found.slice(1) : [];
  for (const setting of [...found].reverse()) {
    const [start, end] = extent(lines, setting);
    if (gone.includes(setting)) out.splice(start, end - start);
    else if (setting === target) out.splice(start, end - start, ...rewrite(lines.slice(start, end), value, front));
  }
  return out;
}

export function setName({ lines, tree }: Source, path: string, name: string): string[] {
  const node = find(tree, path)!;
  const out = [...lines];
  if (node === tree && tree.front) {
    const at = lines.findIndex((line) => line.startsWith("title:"));
    out.splice(at < 0 ? 1 : at, at < 0 ? 0 : 1, `title: ${name}`);
  } else if (node === tree) {
    const has = titled(node, lines);
    const at = has ? node.line - 1 : settingStart(lines, tree, node);
    out.splice(at, has ? 1 : 0, ...(name ? [`# ${name}`] : []));
  } else if (name) {
    const [, marks, rest] = /^(#+[ \t]+)(.*)$/.exec(lines[node.line - 1]!)!;
    const kind = node.kind ? `${rest!.split(":")[0]}: ` : "";
    out[node.line - 1] = marks + kind + name;
  }
  return out;
}

export function setBody({ lines, tree }: Source, path: string, run: number, value: string): string[] {
  const node = find(tree, path)!;
  const out = [...lines];
  const added = value ? value.split("\n") : [];
  const found = runs(node)[run];
  if (found) {
    out.splice(found[0], found[1] - found[0], ...added);
    return out;
  }
  if (!value) return out;
  const at = trimmed(lines, ownEnd(lines, tree, node));
  const before = at > 0 ? [""] : [];
  const next = blank(lines[at]) ? [] : [""];
  out.splice(at, 0, ...before, ...added, ...next);
  return out;
}

export function addBlock({ lines, tree }: Source, path: string, heading: string): string[] {
  const node = find(tree, path)!;
  const out = [...lines];
  const at = trimmed(lines, blockEnd(lines, tree, node));
  const before = at > 0 ? [""] : [];
  const next = at < lines.length && blank(lines[at]) ? [] : [""];
  out.splice(at, 0, ...before, heading, ...next);
  return out;
}

export function removeBlock({ lines, tree }: Source, path: string): string[] {
  const node = find(tree, path)!;
  const end = blockEnd(lines, tree, node);
  const out = [...lines];
  out.splice(node.line - 1, end - node.line + 1);
  if (end < lines.length) return out;
  return [...out.slice(0, trimmed(out, out.length)), ""];
}
