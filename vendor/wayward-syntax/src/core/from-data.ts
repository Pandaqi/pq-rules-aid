import { child, findKey, rootPart } from "./keys.ts";
import { single, type Data } from "./to-data.ts";
import { escape, node, SETTING } from "./text.ts";
import { infer } from "./values.ts";
import type { Key, Node, Part, Schema } from "./types.ts";

const plain = (value: unknown): value is Data =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const scalar = (value: unknown) => value === null || typeof value !== "object";

const name = (key: string) =>
  key.replace(/[^\p{L}\p{N}_\-$@ ]|^[ $]|[ ]$/gu, "\\$&");

const block = (text: string) =>
  text.includes("\n") && !/^\s|\n$|\r|[ \t](\n|$)/.test(text);

function auto(value: unknown): string {
  if (value !== "" && typeof value === "object" && value !== null) return "{}";
  if (typeof value !== "string") return String(value);
  const written = block(value) ? value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|") : escape(value);
  return typeof infer(written) === "string" ? written : `\\${written}`;
}

function text(value: unknown): string {
  if (typeof value === "boolean") return value ? "yes" : "no";
  const written = String(value);
  return block(written) ? written.replace(/\\/g, "\\\\") : escape(written);
}

function values(key: Key | undefined, value: unknown): string[] | undefined {
  const is = key?.is ?? "auto";
  const list = Array.isArray(value) ? value : undefined;
  if (list && is === "rows") return list.map((row: unknown[]) => row.map(text).join(" | "));
  if (list && is === "pairs")
    return [list.map((pair: unknown[]) => pair.map(text).join(" :: ")).join(" | ") || "|"];
  if (plain(value) || list?.some((v) => !scalar(v))) return undefined;
  const one = is === "auto" ? auto : text;
  if (!list) return [one(value)];
  return [list.map(one).join(" | ") + (list.length < 2 ? " |" : "")];
}

function settings(here: Node, part: Part, data: Data, prefix = "") {
  for (const [raw, value] of Object.entries(data)) {
    if (!prefix && raw.startsWith("$")) continue;
    put(here, part, prefix ? `${prefix}.${name(raw)}` : name(raw), value);
  }
}

function put(here: Node, part: Part, key: string, value: unknown) {
  const found = findKey(part.keys, key)?.[1];
  const written = values(found, value);
  if (written) {
    for (const entry of written) here.settings.push({ key, value: entry.trim() === "|" ? "|" : entry, line: 0 });
  } else if (Array.isArray(value)) value.forEach((entry, i) => put(here, part, `${key}[${i}]`, entry));
  else if (Object.keys(value as Data).length) settings(here, part, value as Data, key);
  else here.settings.push({ key, value: "{}", line: 0 });
}

const flat = (value: unknown): string[] =>
  (value as (Data | string)[]).flatMap((entry) => {
    if (typeof entry === "string") return [entry];
    const inner = entry.$items ? flat(entry.$items).map((l) => `  ${l}`) : [];
    return [entry.text as string, ...inner];
  });

function table(rows: Data[]): string[] {
  const names = Object.keys(rows[0]!);
  const line = (cells: unknown[]) => `| ${cells.join(" | ")} |`;
  return [line(names), line(names.map(() => "---")), ...rows.map((r) => line(names.map((n) => auto(r[n]))))];
}

function body(here: Node, value: unknown, isTree = false) {
  if (value === undefined) return;
  const list = value as Data[];
  const rows = () => (!isTree && plain(list[0]) ? table(list) : flat(list));
  here.body = (typeof value === "string" ? value.split("\n") : rows()).map((text) => ({ text, line: 0 }));
}

const fits = (part: Part, value: unknown) => {
  if (part.holds === "prose") return typeof value === "string";
  if (part.holds === "settings") return plain(value) && Object.values(value).every(scalar);
  return Array.isArray(value) && value.every((v) => plain(v) || typeof v === "string");
};

export function fromData(data: Data, schema: Schema): Node {
  const root = node(typeof data.title === "string" ? data.title : "", "", 1, 0);
  const top = rootPart(schema);
  const after: Node[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith("$") || (key === "title" && root.name)) continue;
    const part = schema.parts[key];
    if (part && single(part) && fits(part, value)) {
      const made = node("", key, 2, 0);
      if (part.holds === "settings") settings(made, part, value as Data);
      else body(made, value, part.holds === "tree");
      after.push(made);
    } else put(root, top, name(key), value);
  }
  body(root, data.$tree ?? data.$text ?? data.$lines, "$tree" in data);
  const build = (parent: Node, parentPart: Part, atRoot: boolean, entry: Data) => {
    const level = (entry.$level as number) ?? parent.level + 1;
    const heading = entry.$kind ? `${entry.$kind}: ${entry.$name ?? ""}` : (entry.$name ?? "");
    const found = child(schema, parentPart, atRoot, level, heading);
    const made = node(entry.$name ?? "", entry.$kind ?? "", level, 0);
    settings(made, found.part, entry);
    body(made, entry.$tree ?? entry.$text ?? entry.$lines, "$tree" in entry);
    for (const next of entry.$items ?? []) build(made, found.part, false, next);
    parent.nodes.push(made);
  };
  for (const entry of data.$parts ?? []) build(root, top, true, entry);
  root.nodes.push(...after);
  if (root.body.length && SETTING.test(root.body[0]!.text)) root.body.unshift({ text: "", line: 0 });
  return root;
}
