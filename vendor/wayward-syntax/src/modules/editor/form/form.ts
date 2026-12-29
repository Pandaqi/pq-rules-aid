import { findKey, walk } from "../../../core/keys.ts";
import type { Key, Node, Part, Problem, Schema } from "../../../core/types.ts";
import { button, make } from "../dom.ts";
import type { Words } from "../locale.ts";
import { flatten, runs } from "../text/blocks.ts";
import { fieldRow, shownValue } from "./fields.ts";

export interface FormState {
  doc: Document;
  words: Words;
  language: string;
  prefix: string;
  lines: string[];
  tree: Node;
  schema: Schema;
  problems: Problem[];
  added: Set<string>;
}

interface Block {
  node: Node;
  part: Part;
  path: string;
}

const SHOW_ALL = 12;
const OPEN_ALL = 8;

const pretty = (name: string) => name.replace(/-/g, " ");

export const spokenName = (name: string, thing: { words?: Record<string, string> } | undefined, language: string) =>
  thing?.words?.[language] ?? name;

export function blocks(tree: Node, schema: Schema): Block[] {
  const paths = new Map(flatten(tree).map((p) => [p.node, p.path]));
  const out: Block[] = [];
  walk(tree, schema, (node, part) => out.push({ node, part, path: paths.get(node)! }));
  return out;
}

const titleOf = (state: FormState, { node, path }: Block) =>
  path ? [node.kind, node.name].filter(Boolean).join(": ") : state.words.work;

const pick = (state: FormState, label: string, attributes: Record<string, string>, options: [string, string][]) => {
  const { doc } = state;
  const list = [["", `${label}…`] as [string, string], ...options].map(([value, text]) =>
    make(doc, "option", { value, "data-key": value }, text),
  );
  return make(doc, "select", { class: "ws-add", "aria-label": label, "data-key": label, ...attributes }, ...list);
};

function settings(state: FormState, block: Block): HTMLElement[] {
  const { doc, words, language } = state;
  const { node, part, path } = block;
  const own = Object.keys(part.keys).filter((name) => name !== "*");
  const present = [...new Set(node.settings.map((s) => s.key))];
  const asked = [...state.added].filter((id) => id.startsWith(`${path}:`)).map((id) => id.slice(path.length + 1));
  const all = own.length <= SHOW_ALL;
  const shown = [...new Set([...own.filter((n) => all || part.keys[n]!.needed || present.includes(n) || asked.includes(n)), ...present, ...asked])];
  const rows = shown.map((name) => {
    const found = node.settings.filter((s) => s.key === name);
    const key: Key = findKey(part.keys, name)?.[1] ?? { is: "text", help: "" };
    return fieldRow({
      doc, words, key,
      id: `${state.prefix}${path}-${name}`,
      name: `${path}:${name}`,
      label: pretty(spokenName(name, key, language)),
      value: shownValue(key, found),
      problem: state.problems.find((p) => found.some((s) => s.line === p.line)),
    });
  });
  const hidden = own.filter((name) => !shown.includes(name));
  if (hidden.length)
    rows.push(pick(state, words.add, { "data-add": path }, hidden.map((n) => [n, `${pretty(n)}: ${part.keys[n]!.help}`])));
  if (part.keys["*"])
    rows.push(make(doc, "input", { class: "ws-add", type: "text", "data-addname": path, "data-key": "addname", "aria-label": words.addName, placeholder: `${words.addName}…` }));
  return rows;
}

function bodies(state: FormState, block: Block): HTMLElement[] {
  const { doc, words, lines } = state;
  const { node, part, path } = block;
  const found = runs(node);
  if (!found.length && part.holds === "settings") return [];
  return (found.length ? found : [undefined]).map((run, i) =>
    fieldRow({
      doc, words,
      id: `${state.prefix}${path}-body${i}`,
      name: `${path}:~${i}`,
      label: `${words.body} ${titleOf(state, block)}`,
      value: run ? lines.slice(run[0], run[1]).join("\n") : "",
      long: true,
      code: part.holds === "lines" || part.holds === "tree",
    }),
  );
}

function adders(state: FormState, block: Block): HTMLElement[] {
  const { doc, words } = state;
  const { part, path } = block;
  if (!path) return [];
  const kinds = Object.keys(part.inside?.kinds ?? {});
  const label = `${words.addThing} ${titleOf(state, block)}`;
  if (kinds.length) return [pick(state, label, { "data-sub": path }, kinds.map((k) => [k, k]))];
  if (part.holds !== "items" && !part.inside) return [];
  return [button(doc, `${words.addItem} ${titleOf(state, block)}`, { "data-act": "item", "data-path": path, "data-key": "item", class: "ws-add" })];
}

function section(state: FormState, block: Block, open: boolean): HTMLElement {
  const { doc, words } = state;
  const { node, path } = block;
  const named = !path || !node.kind || !!node.name;
  const title = named
    ? [fieldRow({
        doc, words,
        id: `${state.prefix}${path}-title`,
        name: `${path}:#`,
        label: path ? words.name : words.title,
        value: node.name,
      })]
    : [];
  const inner = [...title, ...settings(state, block), ...bodies(state, block), ...adders(state, block)];
  if (!path) return make(doc, "div", { class: "ws-section", "data-node": "", "data-key": "root" }, ...inner);
  const remove = button(doc, `${words.remove} ${titleOf(state, block)}`, { "data-act": "remove", "data-path": path, "data-key": "remove", class: "ws-remove" });
  return make(
    doc,
    "details",
    { class: "ws-section", "data-node": path, "data-key": path, style: `--depth:${node.level - 2}`, ...(open && { open: "" }) },
    make(doc, "summary", { "data-key": "summary" }, titleOf(state, block)),
    ...inner,
    remove,
  );
}

function parts(state: FormState): HTMLElement[] {
  const { schema, tree, words, language } = state;
  const have = new Set(tree.nodes.map((n) => n.kind));
  const options = Object.entries(schema.parts)
    .filter(([name, part]) => name === "*" || part.many || !have.has(name))
    .map(([name, part]): [string, string] => [name, name === "*" ? words.newPart : spokenName(name, part, language)]);
  return options.length ? [pick(state, words.addPart, { "data-part": "" }, options)] : [];
}

export function form(state: FormState): HTMLElement {
  const all = blocks(state.tree, state.schema);
  const sections = all.map((block) => section(state, block, all.length <= OPEN_ALL));
  return make(state.doc, "div", { class: "ws-form" }, ...sections, ...parts(state));
}
