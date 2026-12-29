import { closest, findKey } from "../../core/keys.ts";
import { parse } from "../../core/parse.ts";
import { problem, split, unescape } from "../../core/text.ts";
import type { Key, Node, Schema } from "../../core/types.ts";
import { make, usual } from "./look.ts";
import neutral from "./neutral/neutral.theme" with { type: "text" };
import { layer, palette, type Entries, type Entry } from "./palette.ts";
import { leavesFolder, OWN_FOLDER, safeColor, safeFile, safeLength, safeWord } from "./safe.ts";
import { themeSchema } from "./schema.ts";
import type { Box, Display, Font, Found, Look, Theme, Thing, ThingName } from "./types.ts";
import { THINGS } from "./words.ts";

export interface Options {
  look?: Look;
  display?: Display;
  mood?: string;
  folders?: string[];
}

type Sections = Record<string, Entries>;

const SHAPE = { corner: "8px", line: "1px", edge: "smooth", shadow: "soft", space: "1rem", scale: "1.2", align: "left" };
const FEEL = { motion: "calm", speed: "1", reveal: "fade", celebrate: "none" };
const FAMILY = "system-ui, sans-serif";
const EXTENDS_NEUTRAL = /^extends\s*=>\s*neutral\s*$/m;

function gather(into: Sections, id: string, node: Node, source: number) {
  const out = (into[id] ??= {});
  const seen = new Set<string>();
  for (const { key, value, line } of node.settings) {
    const joined = seen.has(key) && /^(art$|fonts$|mood:[^/]*$)/.test(id) ? `${out[key]!.value} | ${value}` : value;
    out[key] = { value: joined, line, source };
    seen.add(key);
  }
}

function read(texts: string[], schema: Schema, problems: Found[]) {
  const sections: Sections = {};
  let name = "";
  const builtIn = !texts.length || EXTENDS_NEUTRAL.test(texts[0]!) ? [neutral] : [];
  [...builtIn, ...texts].forEach((text, index) => {
    const source = index - builtIn.length;
    const { tree, problems: found } = parse(text, schema);
    problems.push(...found.map((p) => ({ ...p, source })));
    name = tree.name || name;
    gather(sections, "", tree, source);
    for (const node of tree.nodes.filter((n) => n.kind)) {
      const id = node.kind === "mood" ? `mood:${node.name}` : node.kind;
      gather(sections, id, node, source);
      for (const child of node.nodes) gather(sections, `${id}/${child.kind}`, child, source);
    }
  });
  return { sections, name };
}

const map = <T>(entries: Entries, value: (entry: Entry, key: string) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, value(entry, key)]));

const flat = (entries: Entries) => map(entries, (entry) => unescape(entry.value));

function fits(key: Key, value: string, id: string, setting: string): boolean {
  if (id === "fonts" || key.is === "list") return true;
  if (key.is === "choice") return key.choices!.includes(value.toLowerCase());
  if (key.is === "color") return safeColor(value);
  if (key.is === "number") return !isNaN(Number(value));
  if (id === "shape" || setting === "corner") return safeLength(value);
  return (id === "feel" && setting !== "celebrate") || setting === "music-volume" ? safeWord(value) : safeFile(value) || leavesFolder(value);
}

function meant(p: Found): Found {
  const found = /^"(.*)" is not one of the choices$/.exec(p.why)?.[1];
  const word = found && closest(found, p.fix.slice(p.fix.indexOf(":") + 1).split(",").map((w) => w.trim()));
  return word ? { ...p, fix: `Did you mean "${word}"? ${p.fix}` } : p;
}

function reader(sections: Sections, folders: string[], problems: Found[]) {
  const bad = (entry: Entry, why: string, fix: string) => {
    if (!problems.some((p) => p.line === entry.line && p.source === entry.source))
      problems.push({ ...problem(entry.line, why, fix), source: entry.source });
  };
  const take = (id: string, keys: Record<string, Key>): Entries => {
    const out: Entries = {};
    for (const [setting, entry] of Object.entries(sections[id] ?? {})) {
      const key = findKey(keys, setting)?.[1];
      if (!key) continue;
      if (fits(key, entry.value, id, setting)) out[setting] = entry;
      else bad(entry, `"${entry.value}" cannot be used here`, "See the reference page");
    }
    return out;
  };
  const place = (entry: Entry, file = entry.value) => {
    if (entry.source < 0) return "";
    if (leavesFolder(file)) {
      bad(entry, `"${file}" is outside the theme's folder`, OWN_FOLDER);
      return "";
    }
    if (!safeFile(file)) {
      bad(entry, `"${file}" is not a file next to the theme`, "Use a relative path, nothing from the network");
      return "";
    }
    const folder = folders[entry.source];
    return folder ? `${folder}/${file}` : file;
  };
  return { take, place };
}

type Place = ReturnType<typeof reader>["place"];

function font(entry: Entry, place: Place): Font {
  const [first = [], ...more] = split(entry.value, "|").map((item) => split(item, "::").map(unescape));
  const [family = "", file] = first;
  const files = [...(file ? [[file, ""]] : []), ...more];
  return {
    family,
    files: files.map(([path, style = ""]) => ({ file: place(entry, path!), style })).filter((f) => f.file),
  };
}

function fontsOf(written: Entries, place: Place): Record<string, Font> {
  const body = written.body ? font(written.body, place) : { family: FAMILY, files: [] };
  return {
    heading: body,
    label: body,
    code: { family: "ui-monospace, monospace", files: [] },
    hand: { family: "cursive", files: [] },
    ...map(written, (entry) => font(entry, place)),
    body,
  };
}

type Tools = ReturnType<typeof reader>;

function thing(own: Entries, sizes: [number, number] | undefined, place: Place): Thing {
  const { size, ...made }: Thing & Record<string, unknown> = flat(own);
  if (own.icon) made.icon = place(own.icon);
  const [least, most] = sizes ?? [0, 0];
  const number = Number(own.size?.value);
  return number >= least && number <= most ? { ...made, size: number } : made;
}

function thingsOf(look: Look | undefined, schema: Schema, { take, place }: Tools) {
  const things: Record<string, Thing> = {};
  if (!look) return things;
  for (const [kind, def] of Object.entries(schema.parts[look.tool]!.inside!.kinds!)) {
    const made = thing(take(`${look.tool}/${kind}`, def.keys), look.things![kind]!.size, place);
    if (Object.keys(made).length) things[kind] = made;
  }
  return things;
}

function looksOf(schema: Schema, { take, place }: Tools, mood: string, world: Parameters<typeof make>[3]) {
  const part = schema.parts.look!;
  const names = { ...take("look", part.keys), ...take(`${mood}/look`, part.keys) };
  const written: string[] = [];
  const look = {} as Record<ThingName, Box>;
  for (const name of THINGS) {
    const own = thing(take(`look/${name}`, part.inside!.kinds![name]!.keys), [0.5, 3], place);
    const { look: chosen, ...rest } = own;
    const word = (chosen ?? names[name]?.value)?.toLowerCase();
    if (word || Object.keys(rest).length) written.push(`look.${name}`);
    if (rest.color) written.push(`color.${name}`);
    look[name] = make(name, word ?? usual(name), rest, world);
  }
  return { look, written };
}

function misplaced(written: Entries, look: Look, problems: Found[]) {
  for (const [key, { line, source }] of Object.entries(written)) {
    if (!look.things?.[key]) continue;
    for (const one of problems.filter((p) => p.line === line && p.source === source))
      one.fix = `Write ### ${key} under ## ${look.tool}, then look => ${written[key]!.value}`;
  }
}

const WORDED: Record<string, string> = { celebrate: "none confetti glow" };

function feelOf(written: Entries, { place }: Tools, problems: Found[]) {
  const out = { ...FEEL, ...flat(written) };
  const entry = written.celebrate;
  const words = WORDED.celebrate!.split(" ");
  if (!entry || words.includes(entry.value)) return out;
  if (entry.value.includes(".")) return { ...out, celebrate: place(entry) || "none" };
  const near = closest(entry.value, words);
  const fix = near ? `Did you mean "${near}"?` : `Write one of: ${words.join(", ")}, or a picture`;
  problems.push({ ...problem(entry.line, `"${entry.value}" is not one of the choices`, fix), source: entry.source });
  return { ...out, celebrate: "none" };
}

export function resolveTheme(texts: string[], options: Options = {}): Theme {
  const { look, display = "light", mood, folders = [] } = options;
  const schema = themeSchema(look);
  const problems: Found[] = [];
  const { sections, name } = read(texts, schema, problems);
  const tools = reader(sections, folders, problems);
  const { take, place } = tools;
  const shared = (id: string) => take(id, schema.parts[id]!.keys);
  const used = (found: Record<string, string>) => Object.fromEntries(Object.entries(found).filter(([, value]) => value));
  const files = (entries: Entries) => used(map(entries, (entry, key) => (key === "music-volume" ? entry.value : place(entry))));

  const moodId = `mood:${mood}`;
  if (mood && !sections[moodId]) {
    const moods = Object.keys(sections).filter((id) => /^mood:[^/]*$/.test(id)).map((id) => id.slice(5));
    const near = closest(mood, moods);
    problems.push({ ...problem(1, `No mood is called "${mood}"`, near ? `Did you mean "${near}"?` : "Add ## mood: and its name", "warning"), source: 0 });
  }
  const moodAll = mood && sections[moodId] ? take(moodId, schema.parts.mood!.keys) : {};
  const colorKeys = schema.parts.colors!.keys;
  const moodPart = (colored: boolean) => Object.fromEntries(Object.entries(moodAll).filter(([key]) => !!colorKeys[key] === colored));
  const given = layer(shared("colors"), shared("dark"), moodPart(true), display);

  const pictures: Entries = { ...shared("art"), ...moodPart(false) };
  const printing = display === "print";
  if (printing || display === "high-contrast") for (const key of ["background", "background-strength", "pattern"]) delete pictures[key];
  const art = map(pictures, (entry, key) =>
    split(entry.value, "|")
      .filter(Boolean)
      .map(unescape)
      .map((file) => (key === "background-strength" ? file : place(entry, file)))
      .filter(Boolean),
  );

  const { "heading-style": style, ...written } = shared("fonts");
  const fonts = fontsOf(written, place);
  const shape = shared("shape");
  const icons = files(shared("icons"));
  const sound = files(shared("sound"));
  const moves = shared("feel");
  const feel = feelOf(moves, tools, problems);
  const { css, code, ...settings } = look ? flat(take(look.tool, schema.parts[look.tool]!.keys)) : ({} as Record<string, string>);
  const things = thingsOf(look, schema, tools);
  if (look) misplaced(sections[look.tool] ?? {}, look, problems);
  const filesOf = (from: Entries) => {
    const picked = Object.entries(from).filter(([key]) => key === "css" || key === "code");
    return used(map(Object.fromEntries(picked), (entry) => place(entry)));
  };
  const extra = filesOf(take("", schema.head));
  const tool = look ? filesOf(take(look.tool, schema.parts[look.tool]!.keys)) : {};
  const colors = palette(given, display, problems);
  const made = { ...SHAPE, ...flat(shape), ...(printing && { shadow: "none" }) };
  const ten = looksOf(schema, tools, moodId, { colors, shape: made, display });
  const unique = new Map(problems.map((p) => [`${p.source}:${p.line}:${p.why}`, meant(p)]));

  return {
    name,
    display,
    colors,
    fonts,
    shape: made,
    art,
    icons,
    sound,
    feel,
    settings,
    things,
    look: ten.look,
    headingStyle: (style?.value.toLowerCase() ?? "bold") as Theme["headingStyle"],
    ...extra,
    own: tool,
    written: [
      ...ten.written,
      ...(style ? ["headings"] : []),
      ...(Object.keys(given).length ? ["colors"] : []),
      ...Object.keys(written).map((key) => `fonts.${key}`),
      ...Object.keys(moves).map((key) => `feel.${key}`),
      ...Object.keys(made).filter((key) => key in shape || (printing && key === "shadow")).map((key) => `shape.${key}`),
    ],
    problems: [...unique.values()].filter((p) => p.source >= 0),
  };
}
