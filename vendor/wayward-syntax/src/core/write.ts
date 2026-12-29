import { child, rootPart, spoken } from "./keys.ts";
import { word } from "./text.ts";
import type { Node, Part, Schema, Setting } from "./types.ts";

const indent = (value: string) => value.split("\n").map((l) => (l ? `  ${l}` : "")).join("\n");

const setting = (key: string, value: string) =>
  value.includes("\n") ? `${key} =>\n${indent(value)}` : `${key} => ${value}`;

const list = (value: string) => (value.includes(" | ") ? `[${value.split(" | ").join(", ")}]` : value);

function head(here: Node, part: Part, language: string): string[] {
  const name = (s: Setting) => spoken(s.key, part.keys, language);
  if (!here.front)
    return [...here.remarks.map((r) => `// ${r}`), ...here.settings.map((s) => setting(name(s), s.value))];
  const lines = here.settings.map((s) =>
    s.value.includes("\n") ? `${s.key}:\n${indent(s.value)}` : `${s.key}: ${list(s.value)}`,
  );
  return ["---", `title: ${here.name}`, ...lines, "---"];
}

export function write(tree: Node, schema?: Schema): string {
  const language = tree.settings.find((s) => s.key === "language")?.value ?? "en";
  const out: string[] = [];
  const go = (here: Node, part: Part, title: string | undefined) => {
    const atRoot = title === undefined;
    const block = atRoot && !here.front && here.name ? [`# ${here.name}`] : [];
    if (title) block.push(title);
    block.push(...head(here, part, language));
    if (here.body.length) {
      if (block.length) block.push("");
      block.push(...here.body.map((l) => l.text));
    }
    if (block.length) out.push(block.join("\n"));
    for (const next of here.nodes) {
      const heading = next.kind ? `${next.kind}: ${next.name}` : next.name;
      const found = child(schema, part, atRoot, next.level, heading);
      const list = atRoot && next.level === 2 ? schema?.parts : part.kinds ?? part.inside?.kinds;
      const kind = next.kind && word(next.kind, list?.[next.kind], language);
      const label = kind ? kind + (next.name ? `: ${next.name}` : "") : next.name;
      go(next, found.part, `${"#".repeat(next.level)} ${label}`);
    }
  };
  go(tree, rootPart(schema), undefined);
  return out.join("\n\n") + "\n";
}
