import { child, findKey, rootPart } from "./keys.ts";
import { check } from "./check.ts";
import { node, problem, SETTING } from "./text.ts";
import type { Node, Part, Problem, Schema, Setting } from "./types.ts";

interface Open {
  node: Node;
  part: Part;
}

interface State {
  lines: string[];
  at: number;
  stack: Open[];
  problems: Problem[];
  schema?: Schema;
  fence: number;
  long?: { setting: Setting; lines: string[] };
}

const dedent = (block: string[]) => {
  while (block.length && !block.at(-1)!.trim()) block.pop();
  const depth = Math.min(...block.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)![0].length));
  return block.map((l) => l.slice(depth)).join("\n");
};

function closeLong(state: State) {
  if (!state.long) return;
  while (state.long.lines[0]?.trim() === "") state.long.lines.shift();
  state.long.setting.value = dedent(state.long.lines);
  state.long = undefined;
}

const canonical = (part: Part, raw: string) => findKey(part.keys, raw)?.[0] ?? raw;

function indented(state: State): string {
  const block: string[] = [];
  let next = state.at + 1;
  for (; next < state.lines.length; next++) {
    const line = state.lines[next]!;
    if (/^\s/.test(line) && line.trim()) block.push(line);
    else if (!line.trim() && block.length) block.push("");
    else break;
  }
  if (!block.length) return "";
  state.at = next - 1;
  return dedent(block);
}

function content(state: State, text: string) {
  const { node: here, part } = state.stack.at(-1)!;
  const line = state.at + 1;
  const empty = !here.body.length && !here.nodes.length;
  if (!text.trim() && !here.body.length) return;
  if (text.startsWith("//") && empty) {
    here.remarks.push(text.slice(2).trim());
    return;
  }
  const setting = empty && SETTING.exec(text);
  if (setting && !/^\s/.test(text)) {
    const value = setting[2]!.trim() || indented(state);
    here.settings.push({ key: canonical(part, setting[1]!.trim()), value, line });
    return;
  }
  if (text.startsWith("```")) state.fence = line;
  here.body.push({ text, line });
}

const structured = (schema?: Schema) => !schema || schema.body === "lines" || Object.keys(schema.parts).length > 0;

function title(state: State, text: string): boolean {
  const root = state.stack[0]!.node;
  if (root.name || root.nodes.length || root.body.length) return false;
  root.name = text;
  root.line = state.at + 1;
  state.stack.length = 1;
  return true;
}

function heading(state: State, level: number, text: string, raw: string) {
  const line = state.at + 1;
  if (level === 1 && title(state, text)) return;
  if (level === 1 && structured(state.schema))
    state.problems.push(problem(line, "A second title", "Start a part with ##"));
  if (level === 1) return content(state, raw);
  while (state.stack.length > 1 && state.stack.at(-1)!.node.level >= level) state.stack.pop();
  const top = state.stack.at(-1)!;
  const root = state.stack.length === 1;
  const schema = state.schema;
  const def = root ? level === 2 || schema?.parts["*"] : top.part.holds === "items" || top.part.inside;
  const long = !root && !top.part.inside && level === 4 && top.node.level === 3 && findKey(top.part.keys, text);
  if (long && long[1].help !== "") {
    const setting = { key: long[0], value: "", line };
    top.node.settings.push(setting);
    state.long = { setting, lines: [] };
    return;
  }
  if (schema && !def && !(root && level === 2)) {
    if (!root && top.part.holds !== "prose")
      state.problems.push(problem(line, `A part with ${top.part.holds} has no items`, "Remove the # signs or use ##"));
    return content(state, raw);
  }
  if (root && level === 2 && schema && !Object.keys(schema.parts).length) return content(state, raw);
  const found = child(schema, top.part, root, level, text);
  if (!found.known)
    state.problems.push(problem(line, `No part is called "${text}"`, `Use one of: ${Object.keys(schema!.parts).join(", ")}`, "warning"));
  const next = node(found.name, found.kind, level, line);
  top.node.nodes.push(next);
  state.stack.push({ node: next, part: found.part });
}

function step(state: State) {
  const text = state.lines[state.at]!;
  if (state.fence) {
    if (text.startsWith("```")) state.fence = 0;
    state.stack.at(-1)!.node.body.push({ text, line: state.at + 1 });
    return;
  }
  const marks = /^(#{1,6})(?:[ \t]+(.*))?$/.exec(text);
  if (state.long && (!marks || marks[1]!.length > 4)) return void state.long.lines.push(text);
  closeLong(state);
  if (marks?.[2]?.trim()) return heading(state, marks[1]!.length, marks[2].trim(), text);
  const top = state.stack.at(-1)!.part;
  if (/^#{2,6}[^#\s]/.test(text) && structured(state.schema) && (top.holds !== "prose" || state.stack.length === 1))
    state.problems.push(problem(state.at + 1, "A heading needs a space after #", `Write "${text.replace(/^#+/, "$& ")}"`));
  content(state, text);
}

function front(state: State) {
  const root = state.stack[0]!.node;
  const end = state.lines.indexOf("---", 1);
  if (state.lines[0] !== "---" || end < 0) return;
  root.front = true;
  for (state.at = 1; state.at < end; state.at++) {
    const found = /^([\w-]+):[ \t]*(.*)$/.exec(state.lines[state.at]!);
    if (!found) continue;
    let value = found[2]!.replace(/^\[(.*)\]$/, (_, list: string) => list.split(/,\s*/).join(" | ")).replace(/^"(.*)"$/, "$1");
    if (!value) value = indented(state);
    if (found[1] === "title") root.name = value;
    else root.settings.push({ key: canonical(state.stack[0]!.part, found[1]!), value, line: state.at + 1 });
  }
  state.at = end + 1;
}

const tidy = (here: Node) => {
  while (here.body.length && !here.body.at(-1)!.text.trim()) here.body.pop();
  here.nodes.forEach(tidy);
};

export function parse(text: string, schema?: Schema): { tree: Node; problems: Problem[] } {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const state: State = {
    lines,
    at: 0,
    stack: [{ node: node("", "", 1, 1), part: rootPart(schema) }],
    problems: [],
    schema,
    fence: 0,
  };
  front(state);
  for (; state.at < lines.length; state.at++) step(state);
  closeLong(state);
  if (state.fence)
    state.problems.push(problem(state.fence, "This ``` block is never closed", "Add a closing ```"));
  const tree = state.stack[0]!.node;
  tidy(tree);
  if (schema) state.problems.push(...check(tree, schema));
  return { tree, problems: state.problems.sort((a, b) => a.line - b.line) };
}
