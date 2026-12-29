import type { Key, Keys, Part, Schema } from "../../core/types.ts";

type Json = Record<string, any>;

const TYPES: Partial<Record<Key["is"], Json>> = {
  list: { type: "array", items: { type: "string" } },
  rows: { type: "array", items: { type: "array", items: { type: "string" } } },
  pairs: { type: "array", items: { type: "array", items: { type: "string" } } },
  number: { type: "number" },
  yesno: { type: "boolean" },
  auto: {},
};

function properties(keys: Keys): Json {
  const out: Json = {};
  for (const [name, key] of Object.entries(keys)) {
    if (name === "*") continue;
    const steps = name.split(".");
    let here = out;
    for (const step of steps.slice(0, -1)) here = (here[step] ??= { type: "object", properties: {} }).properties;
    here[steps.at(-1)!] = { ...(TYPES[key.is] ?? { type: "string" }), description: key.help };
  }
  return out;
}

const entry = { type: "object", properties: { $name: { type: "string" }, $kind: { type: "string" } } };

const BODY: Record<Part["holds"], (part: Part) => Json> = {
  settings: (part) => ({ type: "object", properties: properties(part.keys) }),
  items: () => ({ type: "array", items: entry }),
  lines: () => ({ type: "array" }),
  tree: () => ({ type: "array", items: { type: "object" } }),
  prose: () => ({ type: "string" }),
};

export function jsonSchema(schema: Schema): Json {
  const parts = Object.entries(schema.parts)
    .filter(([name, part]) => name !== "*" && !part.many && part.holds !== "items")
    .map(([name, part]) => [name, BODY[part.holds](part)]);
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: schema.tool,
    type: "object",
    properties: {
      title: { type: "string" },
      $parts: { type: "array", items: entry },
      ...Object.fromEntries(parts),
      ...properties(schema.head),
    },
  };
}
