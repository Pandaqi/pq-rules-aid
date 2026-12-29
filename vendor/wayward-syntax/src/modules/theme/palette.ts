import { problem } from "../../core/text.ts";
import { light, mix, rgb } from "./color.ts";
import { BEHIND, contrast, faint, isText, MARKS } from "./contrast.ts";
import type { Display, Found } from "./types.ts";

export interface Entry {
  value: string;
  line: number;
  source: number;
  own?: boolean;
}

export type Entries = Record<string, Entry>;

const PAPER = "#faf8f3";
const INK = "#211d18";
const ACCENT = "#35658c";
const HUES = ["#2f6f9f", "#b8582f", "#3d7d4a", "#8a4fa0", "#a07a1c", "#2a8a86", "#b0476a", "#5c63b8"];
const BACKDROP = ["surface", "raised", "muted", "line"];

const solid = (value: string | undefined, other: string) => (value && rgb(value) ? value : other);
const lum = (color: string) => light(rgb(color)!);

const claim = (entries: Entries, own: boolean): Entries =>
  Object.fromEntries(Object.entries(entries).map(([name, entry]) => [name, { ...entry, own }]));

function without(entries: Entries, names: string[]): Entries {
  const out = claim(entries, false);
  for (const name of names) delete out[name];
  return out;
}

function darken(base: Entries): Entries {
  const paper = solid(base.paper?.value, PAPER);
  const ink = solid(base.ink?.value, INK);
  if (lum(paper) < lum(ink)) return base;
  const made = { line: 0, source: 0 };
  return {
    ...without(base, BACKDROP),
    paper: { ...made, value: mix("#000000", ink, 0.5) },
    ink: { ...made, value: mix("#ffffff", paper, 0.6) },
  };
}

function printed(given: Entries): Entries {
  const dark = [given.ink, given.paper].find((entry) => entry && contrast(entry.value, "#ffffff")! >= 7);
  const out = without(given, ["paper", "ink", ...BACKDROP.slice(0, 2)]);
  return dark ? { ...out, ink: { ...dark, own: false } } : out;
}

export function layer(colors: Entries, dark: Entries, mood: Entries, display: Display): Entries {
  let out = claim(colors, true);
  if (display === "dark") out = { ...darken(out), ...claim(dark, true) };
  if (mood.paper || mood.surface) out = without(out, BACKDROP);
  out = { ...out, ...claim(mood, true) };
  return display === "print" ? printed(out) : out;
}

export function push(color: string, backs: string[], least: number): string {
  const worst = (value: string) => Math.min(...backs.map((back) => contrast(value, back)!));
  const end = worst("#000000") > worst("#ffffff") ? "#000000" : "#ffffff";
  for (let part = 0; part < 1; part += 0.05) {
    const next = part ? mix(color, end, part) : color;
    if (worst(next) >= least) return next;
  }
  return end;
}

export function palette(given: Entries, display: Display, problems: Found[]): Record<string, string> {
  const high = display === "high-contrast";
  const night = display === "dark";
  const out: Record<string, string> = {};
  const stand: Record<string, string> = { paper: display === "print" ? "#ffffff" : night ? "#161412" : PAPER, ink: night ? PAPER : INK };
  const known = (name: string) => solid(out[name], stand[name] ?? ACCENT);
  const warn = (entry: Entry, found: ReturnType<typeof problem>) => problems.push({ ...found, source: entry.source });

  for (const entry of Object.values(given))
    if (entry.own && !rgb(entry.value))
      warn(entry, problem(entry.line, `Cannot compute the contrast of "${entry.value}"`, "Write #hex, rgb() or oklch()", "warning"));

  const settle = (name: string, fallback: () => string) => {
    const entry = given[name];
    let value = entry?.value ?? fallback();
    const backs = BEHIND[name] ?? [];
    const least = high ? 7 : isText(name) ? 4.5 : 3;
    const failing = rgb(value) ? backs.find((back) => contrast(value, known(back))! < least) : undefined;
    out[name] = value;
    if (!failing) return;
    if (entry?.own) warn(entry, faint(entry.line, name, failing, contrast(value, known(failing))!, least));
    if (high || !entry?.own) out[name] = push(value, backs.map(known), least);
  };

  const paper = given.paper?.value ?? (display === "print" ? "#ffffff" : stand.paper!);
  const extreme = lum(solid(paper, stand.paper!)) > 0.18 ? "#ffffff" : "#000000";
  if (high && given.paper?.own && paper !== extreme)
    warn(given.paper, problem(given.paper.line, `High contrast replaces paper with ${extreme}`, "Nothing to change", "warning"));
  out.paper = high ? extreme : paper;

  const toward = () => (lum(known("paper")) > 0.18 ? "#000000" : "#ffffff");
  out.ink = given.ink?.value ?? mix(toward(), known("paper"), 0.12);
  for (const [name, part] of [["surface", 0.05], ["raised", 0.1]] as const) {
    const made = mix(known("paper"), known("ink"), part);
    const fits = contrast(known("ink"), made)! >= (high ? 7 : 4.5);
    out[name] = given[name]?.value ?? (fits ? made : out.paper!);
  }
  const ink = out.ink;
  settle("ink", () => ink);
  settle("muted", () => mix(known("ink"), known("paper"), 0.3));
  settle("line", () => mix(known("paper"), known("ink"), 0.5));
  settle("accent", () => ACCENT);
  settle("accent-ink", () => (lum(known("accent")) > 0.18 ? "#000000" : "#ffffff"));
  settle("second", () => mix(known("accent"), known("ink"), 0.5));
  settle("good", () => "#2e7d46");
  settle("warn", () => "#9a6700");
  settle("bad", () => "#b3362c");
  settle("focus", () => known("accent"));
  MARKS.forEach((name, i) => settle(name, () => mix(HUES[i]!, known("accent"), 0.2)));
  return out;
}
