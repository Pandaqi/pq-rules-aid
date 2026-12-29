import type { Keys, Part, Schema } from "../../core/types.ts";

const table = (keys: Keys): string =>
  [
    "| Key | Value | Help |",
    "|---|---|---|",
    ...Object.entries(keys)
      .filter(([name]) => name !== "*")
      .map(([name, key]) => `| \`${name}\` | ${key.choices ? key.choices.join(", ") : key.is} | ${key.help} |`),
    ...(keys["*"] ? ["", "Other keys are accepted as well."] : []),
  ].join("\n");

function section(title: string, part: Part, depth: number): string[] {
  const mark = "#".repeat(depth);
  const out = [`${mark} ${title}`, `Holds ${part.holds}.`];
  if (Object.keys(part.keys).length) out.push(table(part.keys));
  for (const [name, kind] of Object.entries(part.kinds ?? {})) out.push(...section(name, kind, depth + 1));
  if (part.inside) out.push(...section("inside", part.inside, depth + 1));
  return out;
}

export function reference(schema: Schema): string {
  const out = [`# ${schema.tool}`, `Files: ${schema.extensions.join(", ")}`, "## Top of the file", table(schema.head)];
  for (const [name, part] of Object.entries(schema.parts))
    out.push(...section(name === "*" ? "Any part" : name, part, 2));
  return out.join("\n\n") + "\n";
}
