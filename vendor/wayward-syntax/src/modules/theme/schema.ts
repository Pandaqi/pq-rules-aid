import { closest, keys } from "../../core/keys.ts";
import { problem } from "../../core/text.ts";
import type { Keys, Node, Part, Problem, Schema } from "../../core/types.ts";
import { OPEN, part, schema } from "../schemas/common.ts";
import { checkContrast, MARKS } from "./contrast.ts";
import { LOOKS } from "./look.ts";
import type { Look, ThingLook, ThingName } from "./types.ts";
import { ICONS, SOUNDS, THINGS } from "./words.ts";

const choice = (choices: string[], help: string) => ({ is: "choice" as const, help, choices });

const colors = keys("color", `paper surface raised ink muted line accent accent-ink second good warn bad focus ${MARKS.join(" ")}`, "The * colour");

const art: Keys = {
  ...keys("list", "background pattern frame divider emblem cover", "The * pictures"),
  ...keys("number", "background-strength", "The *"),
};

const colorPart = part("settings", colors, { check: checkContrast });

const SHARED: Schema["parts"] = {
  colors: colorPart,
  dark: colorPart,
  fonts: part("settings", {
    ...keys("pairs", "heading body label code hand", "The * font and its files"),
    "heading-style": choice(["regular", "bold", "capitals"], "How headings are written"),
  }),
  shape: part("settings", {
    ...keys("text", "corner line space scale", "The * size"),
    edge: choice(["smooth", "torn", "stars", "cut"], "How edges are drawn"),
    shadow: choice(["none", "soft", "hard"], "How things cast shadows"),
    align: choice(["left", "center"], "Where text starts"),
  }),
  art: part("settings", art),
  icons: part("settings", { ...keys("text", ICONS.join(" "), "The * icon"), ...OPEN }),
  sound: part("settings", { ...keys("text", SOUNDS.join(" "), "The * sound"), ...OPEN }),
  feel: part("settings", {
    motion: choice(["none", "calm", "lively"], "How much moves"),
    reveal: choice(["none", "fade", "slide", "flip"], "How answers appear"),
    ...keys("text", "speed celebrate", "The *"),
  }),
};

const meant = (line: number, what: string, raw: string, known: string[]): Problem => {
  const near = closest(raw, known);
  return problem(line, `No ${what} is called "${raw}"`, near ? `Did you mean "${near}"?` : `Use one of: ${known.join(", ")}`, "warning");
};

const sized = ([least, most]: [number, number]) => (node: Node) =>
  node.settings
    .filter((s) => s.key === "size" && !(Number(s.value) >= least && Number(s.value) <= most))
    .map((s) => problem(s.line, `The size ${s.value} is outside ${least} to ${most}`, `Write a number from ${least} to ${most}`));

function thing(name: string, own: ThingLook, more: Keys = {}): Part {
  return part(
    "settings",
    {
      ...(own.look && { look: choice(own.look, `How a ${name} is drawn`) }),
      ...(own.icon && keys("text", "icon", "The *")),
      ...(own.color && keys("color", "color", "The *")),
      ...(own.size && keys("number", "size", "The *")),
      ...more,
    },
    own.size && { check: sized(own.size) },
  );
}

function kinds(things: [string, Part][], moved: (node: Node) => Problem | undefined = () => undefined): Part {
  const names = things.map(([name]) => name);
  return part("settings", {}, {
    kinds: Object.fromEntries(things),
    check: (node) => (node.kind ? [] : [moved(node) ?? meant(node.line, "thing", node.name, names)]),
  });
}

const exception = (name: ThingName) =>
  thing(name, { look: LOOKS[name], icon: true, color: true, size: [0.5, 3] }, keys("text", "corner", "The *"));

function looks(wears: Look["wears"] = {}): Part {
  return part(
    "settings",
    Object.fromEntries(THINGS.map((name) => [name, choice(LOOKS[name], `How ${wears[name] ?? `a ${name}`} looks`)])),
    { inside: kinds(THINGS.map((name) => [name, exception(name)])) },
  );
}

function shared(wears: Look["wears"]): Schema["parts"] {
  const look = looks(wears);
  return {
    ...SHARED,
    look,
    mood: part("settings", { ...colors, ...art }, { many: true, check: checkContrast, inside: kinds([["look", look]]) }),
  };
}

const elsewhere = (node: Node) =>
  (THINGS as string[]).includes(node.name)
    ? problem(node.line, `"${node.name}" is shared by all tools`, `Write it under ## look, as "${node.name} => ..." or ### ${node.name}`)
    : undefined;

function tool(look: Look): Part {
  const things = Object.entries(look.things ?? {}).map(([name, own]) => [name, thing(name, own)] as [string, Part]);
  return part(
    "settings",
    {
      ...Object.fromEntries(Object.entries(look.settings ?? {}).map(([name, list]) => [name, choice(list, `The ${name}`)])),
      ...keys("text", "css code", "The * file of this tool"),
    },
    { inside: kinds(things, elsewhere) },
  );
}

export function themeSchema(look?: Look): Schema {
  const known: Schema["parts"] = { ...shared(look?.wears), ...(look && { [look.tool]: tool(look) }) };
  const names = Object.keys(known);
  const other = part("settings", OPEN, {
    many: true,
    inside: part("settings", OPEN),
    check: (node) => (node.level === 2 && closest(node.name, names, 1) ? [meant(node.line, "part", node.name, names)] : []),
  });
  const head: Keys = keys("text", "extends css code", "The * file");
  return schema("theme", ".theme", head, { ...known, "*": other });
}
