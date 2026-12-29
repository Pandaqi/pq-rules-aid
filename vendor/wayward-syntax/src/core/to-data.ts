import { findKey, walk } from "./keys.ts";
import { split, unescape } from "./text.ts";
import { infer, read } from "./values.ts";
import type { Key, Node, Part, Schema, Setting } from "./types.ts";

export type Data = Record<string, any>;

const AUTO: Key = { is: "auto", help: "" };

export const path = (key: string): (string | number)[] =>
  split(key, ".").flatMap((piece) => {
    const found = /^(.*?)((\[\d+\])*)$/.exec(piece)!;
    const indexes = [...found[2]!.matchAll(/\d+/g)].map((m) => Number(m[0]));
    return [unescape(found[1]!), ...indexes];
  });

function place(out: Data, steps: (string | number)[], value: unknown) {
  let here: any = out;
  steps.forEach((step, i) => {
    if (i === steps.length - 1) here[step] = value;
    else {
      if (typeof here[step] !== "object") here[step] = typeof steps[i + 1] === "number" ? [] : {};
      here = here[step];
    }
  });
}

export function settingsData(settings: Setting[], part: Part, out: Data = {}): Data {
  const groups = new Map<string, Setting[]>();
  for (const setting of settings) groups.set(setting.key, [...(groups.get(setting.key) ?? []), setting]);
  for (const [name, group] of groups) place(out, path(name), read(findKey(part.keys, name)?.[1] ?? AUTO, group));
  return out;
}

const cells = (row: string) => split(row.trim().replace(/^\||\|$/g, ""), "|").map(unescape);

function table(lines: string[]): Data[] | string[] {
  if (lines.length < 2 || !lines.every((l) => l.startsWith("|"))) return lines;
  const [names, , ...rows] = lines.map(cells);
  return rows.map((row) => Object.fromEntries(names!.map((n, i) => [n, infer(row[i] ?? "")])));
}

function tree(lines: string[]): Data[] {
  const top: Data[] = [];
  const open: { depth: number; list: Data[] }[] = [{ depth: -1, list: top }];
  for (const line of lines) {
    const depth = line.search(/\S/);
    while (depth <= open.at(-1)!.depth) open.pop();
    const entry: Data = { text: line.trim() };
    open.at(-1)!.list.push(entry);
    open.push({ depth, list: (entry.$items = []) });
  }
  const prune = (entry: Data) => (entry.$items.length ? entry.$items.forEach(prune) : delete entry.$items);
  top.forEach(prune);
  return top;
}

export function bodyData(node: Node, part: Part): unknown {
  if (part.holds === "prose" || part.holds === "items") return node.body.map((l) => l.text).join("\n");
  const lines = node.body.map((l) => l.text).filter((l) => l.trim() && !l.startsWith("//"));
  if (part.holds === "tree") return tree(lines);
  return part.holds === "lines" ? table(lines.map((l) => l.trim())) : lines;
}

const FIELD = { prose: "$text", items: "$text", lines: "$lines", tree: "$tree", settings: "$lines" };

export const single = (part: Part | undefined): boolean =>
  !!part && !part.many && part.holds !== "items";

export function toData(root: Node, schema: Schema): Data {
  const made = new Map<Node, Data>();
  walk(root, schema, (node, part, chain) => {
    const atRoot = !chain.length;
    const out: Data = {};
    const key = chain.length === 1 && node.level === 2 && !node.name ? node.kind : "";
    const flat = key && single(schema.parts[key]) && !node.nodes.length && !(node.settings.length && part.holds !== "settings");
    if (atRoot && node.name) out.title = node.name;
    if (flat && !(key in made.get(root)!)) {
      made.get(root)![key] = part.holds === "settings" ? settingsData(node.settings, part) : bodyData(node, part);
      return;
    }
    if (!atRoot) {
      if (node.kind) out.$kind = node.kind;
      if (node.name) out.$name = node.name;
      if (node.level !== chain.at(-1)!.level + 1) out.$level = node.level;
      const parent = made.get(chain.at(-1)!)!;
      (parent[chain.length === 1 ? "$parts" : "$items"] ??= []).push(out);
    }
    made.set(node, out);
    settingsData(node.settings, part, out);
    if (node.body.length) out[FIELD[part.holds]] = bodyData(node, part);
  });
  return made.get(root)!;
}
