import { norm, split, word } from "./text.ts";
import type { Key, Keys, Node, Part, Schema } from "./types.ts";

export const rootPart = (schema?: Schema): Part => ({
  holds: schema?.body ?? "prose",
  keys: schema?.head ?? {},
});

export const sameName = (name: string, thing: { also?: string[]; words?: Record<string, string> }, raw: string) =>
  [name, ...(thing.also ?? []), ...Object.values(thing.words ?? {})].some((w) => norm(w) === norm(raw));

export function named<T extends { also?: string[]; words?: Record<string, string> }>(
  list: Record<string, T>,
  raw: string,
): string | undefined {
  if (raw !== "*" && Object.hasOwn(list, raw)) return raw;
  return Object.keys(list).find((name) => name !== "*" && sameName(name, list[name]!, raw));
}

export function findKey(keys: Keys, raw: string): [string, Key] | undefined {
  const found = named(keys, raw);
  if (found) return [found, keys[found]!];
  const [first, ...rest] = split(raw, ".");
  if (rest.length) {
    const group = named(keys, first!);
    if (group) return [[group, ...rest].join("."), keys[group]!];
  }
  const any = keys["*"];
  return any && [raw, any];
}

const item = (def: Part, kind: string): Part => {
  const own = def.kinds?.[kind];
  return {
    holds: "prose",
    keys: { ...def.keys, ...own?.keys },
    inside: own?.inside ?? def.inside,
    check: own?.check ?? def.check,
    expand: own?.expand ?? def.expand,
    open: own?.open ?? def.open,
  };
};

function childDef(schema: Schema, parent: Part, atRoot: boolean, level: number): Part | undefined {
  if (atRoot) return level === 2 ? undefined : schema.parts["*"];
  return parent.holds === "items" ? parent : parent.inside;
}

export function child(
  schema: Schema | undefined,
  parent: Part,
  atRoot: boolean,
  level: number,
  heading: string,
): { part: Part; kind: string; name: string; known: boolean } {
  const colon = heading.indexOf(":");
  const first = colon < 0 ? heading : heading.slice(0, colon);
  const rest = colon < 0 ? "" : heading.slice(colon + 1).trim();
  if (!schema) return { part: { holds: "items", keys: {} }, kind: "", name: heading, known: true };
  const def = childDef(schema, parent, atRoot, level);
  const list = def ? (def.kinds ?? {}) : schema.parts;
  const kind = named(list, first) ?? "";
  const name = kind ? rest : heading;
  if (def) return { part: item(def, kind), kind, name, known: true };
  const part = schema.parts[kind] ?? schema.parts["*"];
  if (part) return { part, kind, name, known: true };
  return { part: { holds: "prose", keys: { "*": { is: "auto", help: "" } } }, kind, name, known: false };
}

export function walk(
  tree: Node,
  schema: Schema,
  visit: (node: Node, part: Part, chain: Node[]) => void,
): void {
  const go = (node: Node, part: Part, chain: Node[]) => {
    visit(node, part, chain);
    for (const next of node.nodes) {
      const heading = next.kind ? `${next.kind}: ${next.name}` : next.name;
      const found = child(schema, part, chain.length === 0, next.level, heading);
      go(next, found.part, [...chain, node]);
    }
  };
  go(tree, rootPart(schema), []);
}

export function inherit(key: string, ...chain: (Node | undefined)[]): string | undefined {
  for (const node of chain) {
    const found = node?.settings.filter((s) => s.key === key).at(-1);
    if (found) return found.value;
  }
  return undefined;
}

export const spoken = (key: string, keys: Keys, language: string): string => {
  const [first, ...rest] = split(key, ".");
  if (keys[key]) return word(key, keys[key], language);
  return [word(first!, keys[first!], language), ...rest].join(".");
};

export function closest(raw: string, known: string[], most = Math.max(2, raw.length / 3)): string | undefined {
  const distance = (a: string, b: string) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++)
        next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length]!;
  };
  const scored = known
    .filter((k) => k !== "*")
    .map((k) => [distance(norm(raw), norm(k)), k] as const)
    .sort((a, b) => a[0] - b[0]);
  return scored[0] && scored[0][0] <= most ? scored[0][1] : undefined;
}

export const keys = (is: Key["is"], names: string, help: string, extra: Partial<Key> = {}): Keys =>
  Object.fromEntries(
    names.split(" ").map((name) => [name, { is, help: help.replace("*", name.replace(/-/g, " ")), ...extra }]),
  );
