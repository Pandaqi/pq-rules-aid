import { contrast, mix, rgb } from "./color.ts";
import { push } from "./palette.ts";
import type { Box, Cast, Theme, Thing, ThingName } from "./types.ts";
import { THINGS } from "./words.ts";

interface Recipe {
  tint?: number;
  of?: string;
  from?: string;
  width?: number;
  corner?: number;
  cast?: "hard" | "theme";
  glow?: number;
  stripe?: number;
  under?: number;
  inset?: number;
  style?: Box["style"];
}

const BOXES: Record<string, Recipe> = {
  flat: { tint: 0.3 },
  outline: { width: 2 },
  sticker: { tint: 0.36, from: "ink", width: 2.5, corner: 1.8, cast: "hard" },
  stripe: { tint: 0.07, stripe: 6, corner: 0 },
  paper: { tint: 0.05, of: "ink", from: "line", width: 1, corner: 0.5, cast: "theme" },
  mount: { tint: 0, from: "ink", width: 1, inset: 5, corner: 0, cast: "theme" },
  glow: { tint: 0.12, width: 1.5, glow: 16 },
};
const TITLES: Record<string, Recipe> = { plain: {}, marker: { tint: 0.4, corner: 0.25 }, underline: { under: 3 }, glow: { glow: 14 } };
const LINES: Record<string, Recipe> = Object.fromEntries(
  (["solid", "dashed", "dotted", "double", "hand"] as const).map((style) => [style, { from: "line", width: style === "double" ? 3 : 1, style }]),
);

const recipes = (thing: ThingName) => (thing === "title" ? TITLES : thing === "line" ? LINES : BOXES);

export const LOOKS = Object.fromEntries(THINGS.map((thing) => [thing, Object.keys(recipes(thing))])) as Record<ThingName, string[]>;

const USUAL: Partial<Record<ThingName, string>> = { title: "plain", panel: "paper", choice: "outline", field: "outline", tip: "stripe", line: "solid" };

export const usual = (thing: ThingName) => USUAL[thing] ?? "flat";

export const px = (length: string) => parseFloat(length) * (/r?em$/.test(length) ? 16 : 1);

const NONE: Cast = { x: 0, y: 0, blur: 0, color: "transparent" };

type World = Pick<Theme, "colors" | "shape" | "display">;

function cast(kind: Recipe["cast"], { colors, shape, display }: World): Cast {
  if (!kind || shape.shadow === "none" || display === "print") return NONE;
  if (kind === "hard" || shape.shadow === "hard") return { x: 4, y: 4, blur: 0, color: colors.ink! };
  return { x: 0, y: 2, blur: 12, color: "#0000002e" };
}

function filled(recipe: Recipe, tone: string, { colors, display }: World): { fill: string; ink: string } {
  const least = display === "high-contrast" ? 7 : 4.5;
  const behind = ["paper", "surface", "raised"].map((name) => colors[name]!);
  const ink = (backs: string[]) => ([colors.ink!, ...backs].every(rgb) ? push(colors.ink!, backs, least) : colors.ink!);
  if (recipe.tint === undefined) return { fill: "transparent", ink: ink(behind) };
  const paper = colors.paper!;
  for (let part = recipe.tint; ; part -= 0.06) {
    const fill = part > 0 && rgb(paper) && rgb(tone) ? mix(paper, tone, part) : paper;
    const front = ink([fill]);
    if (part <= 0 || !rgb(fill) || !rgb(front) || contrast(front, fill)! >= least) return { fill, ink: front };
  }
}

export function make(thing: ThingName, name: string, own: Thing, world: World): Box {
  const recipe = recipes(thing)[name]!;
  const { colors, shape, display } = world;
  const tone = own.color ?? colors[recipe.of ?? "accent"]!;
  const line = own.color ?? colors[recipe.from ?? "accent"]!;
  const base = px(shape.line!);
  const glow = recipe.glow && display !== "print" ? { x: 0, y: 0, blur: recipe.glow, color: line } : NONE;
  return {
    look: name,
    ...filled(recipe, tone, world),
    line,
    width: (recipe.width ?? 0) * base,
    style: recipe.style ?? "solid",
    corner: own.corner !== undefined ? px(own.corner) : px(shape.corner!) * (recipe.corner ?? 1),
    edge: shape.edge!,
    stripe: recipe.stripe ?? 0,
    under: (recipe.under ?? 0) * Math.max(base, 1),
    inset: recipe.inset ?? 0,
    shadow: cast(recipe.cast, world),
    glow,
    size: own.size ?? 1,
    icon: own.icon ?? "",
  };
}

export function dress(theme: Theme, thing: ThingName, color: string): Box {
  const { look, corner, size, icon } = theme.look[thing];
  return { ...make(thing, look, { color }, theme), corner, size, icon };
}
