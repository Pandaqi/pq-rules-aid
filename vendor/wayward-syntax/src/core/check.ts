import { closest, findKey, walk } from "./keys.ts";
import { problem, SETTING } from "./text.ts";
import { items, lines, wrong } from "./values.ts";
import type { Key, Node, Part, Problem, Schema, Setting } from "./types.ts";

const values = (key: Key, setting: Setting) =>
  key.is === "list" || key.is === "rows" ? items([setting]) : lines([setting]);

function settings(here: Node, part: Part, out: Problem[]) {
  const seen = new Set<string>();
  for (const setting of here.settings) {
    const found = findKey(part.keys, setting.key);
    if (!found && part.open?.(here)) continue;
    if (!found) {
      const near = closest(setting.key, Object.keys(part.keys));
      out.push(problem(setting.line, `"${setting.key}" is no setting here (kept, unused)`, near ? `Did you mean "${near}"?` : "See the reference page", "warning"));
      continue;
    }
    const [name, key] = found;
    for (const value of values(key, setting)) {
      const bad = wrong(key, value);
      if (bad) out.push(problem(setting.line, ...bad));
    }
    const single = !["list", "rows", "pairs", "auto"].includes(key.is);
    if (single && seen.has(name))
      out.push(problem(setting.line, `"${name}" is set twice; the last counts`, "Remove one", "warning"));
    seen.add(name);
  }
  for (const name of seen) {
    const group = name.slice(0, name.lastIndexOf("."));
    if (name.includes(".") && seen.has(group))
      out.push(problem(here.line, `"${group}" is both a value and a group`, `Rename "${name}" or remove "${group}"`));
  }
}

function late(here: Node, part: Part, out: Problem[]) {
  if (part.holds !== "prose") return;
  for (const line of here.body) {
    const found = SETTING.exec(line.text);
    if (found && findKey(part.keys, found[1]!.trim())?.[1].help)
      out.push(problem(line.line, "A setting after text is read as text", "Move it under the heading", "warning"));
  }
}

function tree(here: Node, out: Problem[]) {
  const depths = [0];
  for (const line of here.body) {
    const depth = line.text.search(/\S/);
    if (depth < 0) continue;
    const deeper = depth > depths.at(-1)!;
    while (depth < depths.at(-1)!) depths.pop();
    if (deeper) depths.push(depth);
    else if (depth !== depths.at(-1))
      out.push(problem(line.line, "This indent matches no line above", "Indent like an earlier line"));
  }
}

export function check(root: Node, schema: Schema): Problem[] {
  const out: Problem[] = [];
  walk(root, schema, (here, part, chain) => {
    out.push(...(part.expand?.(here) ?? []));
    settings(here, part, out);
    late(here, part, out);
    if (part.holds === "tree") tree(here, out);
    for (const [name, key] of Object.entries(part.keys))
      if (key.needed && !here.settings.some((s) => s.key === name))
        out.push(problem(here.line, `"${name}" is missing: ${key.help}`, `Add "${name} => ..."`));
    out.push(...(part.check?.(here, chain) ?? []));
  });
  return out;
}
