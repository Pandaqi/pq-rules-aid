import { toCss } from "../css.ts";
import type { Theme, ThingName } from "../types.ts";
import { THINGS } from "../words.ts";

export type Url = (path: string) => string;

export interface Wearer {
  readonly root: string;
  readonly states: Readonly<Record<string, string>>;
  readonly icons: Readonly<Record<string, string>>;
  readonly cover: string;
  readonly confetti: string;
  readonly base: string;
}

const COLOURED = new RegExp(
  `^(${THINGS.join("|")})-(fill|ink|line|shadow|glow)$`,
);
const CAST = /^((?:-?[\d.]+px ){3})(.+)$/;

export function declarations(theme: Theme, url: Url): Map<string, string> {
  return new Map(
    [
      ...toCss(theme, url).matchAll(
        /--theme-([\w-]+):((?:"(?:[^"\\]|\\.)*"|[^;}"])+);/g,
      ),
    ].map(([, name = "", value = ""]) => [name, value]),
  );
}

export const lines = (found: ReadonlyMap<string, string>) =>
  [...found].map(([name, value]) => `--theme-${name}:${value};`).join("");

function both(light: string, dark: string): string {
  if (light === dark) return light;
  const cast = CAST.exec(light);
  return cast
    ? `${cast[1]}light-dark(${cast[2]},${CAST.exec(dark)?.[2] ?? cast[2]})`
    : `light-dark(${light},${dark})`;
}

const painted = (theme: Theme, url: Url) => {
  const written = theme.written.filter(
    (one) => one === "colors" || /^(look|color)\./.test(one),
  );
  const found = declarations(
    { ...theme, written, fonts: {}, shape: {}, art: {}, icons: {} },
    url,
  );
  const coloured = theme.written.includes("colors");
  return new Map(
    [...found].filter(
      ([name]) =>
        COLOURED.test(name) ||
        (coloured &&
          !/-(line-width|line-style|corner|stripe|under|inset)$/.test(name)),
    ),
  );
};

export function colourMap(
  light: Theme,
  dark: Theme,
  url: Url,
): Map<string, string> {
  const night = painted(dark, url);
  return new Map(
    [...painted(light, url)].map(([name, value]) => [
      name,
      both(value, night.get(name) ?? value),
    ]),
  );
}

const read = (thing: ThingName, key: string, other?: string) =>
  `var(--theme-${thing}-${key}${other === undefined ? "" : `,${other}`})`;

function box(thing: ThingName): string {
  const line = read(thing, "line", "var(--w-line)");
  const width = read(thing, "line-width", "0px");
  return [
    `background-color:${read(thing, "fill", "var(--w-surface)")}`,
    `color:${read(thing, "ink", "var(--w-ink)")}`,
    `border:${width} ${read(thing, "line-style", "solid")} ${line}`,
    `border-inline-start-width:max(${width},${read(thing, "stripe", "0px")})`,
    `border-radius:${read(thing, "corner", "0px")}`,
    `box-shadow:${read(thing, "shadow", "0 0 transparent")},${read(thing, "glow", "0 0 transparent")}`,
    `outline:min(1px,${read(thing, "inset", "0px")}) solid ${line}`,
    `outline-offset:calc(0px - ${read(thing, "inset", "0px")})`,
  ].join(";");
}

const TITLE = [
  `color:${read("title", "ink", "var(--w-ink)")}`,
  "font-family:var(--theme-font-heading,var(--w-heading))",
  "font-weight:var(--theme-heading-weight,700)",
  "text-transform:var(--theme-heading-case,none)",
  `border:0 solid ${read("title", "line", "var(--w-line)")}`,
  `border-bottom-width:${read("title", "under", "0px")}`,
  `padding-bottom:calc(${read("title", "under", "0px")} * 2)`,
  `text-shadow:${read("title", "glow", "0 0 transparent")}`,
].join(";");

const RULE = [
  "display:block",
  "flex:none",
  "width:100%",
  "height:0",
  "margin-block:.75rem",
  "border:0",
  `border-top:max(1px,${read("line", "line-width", "1px")}) ${read("line", "line-style", "solid")} ${read("line", "line", "var(--w-line)")}`,
].join(";");

const WAVE = `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="8"><path d="M0 5q7-4 13-1t12-1 12 1 11 1" fill="none" stroke="black" stroke-width="1.6"/></svg>')`;

const LOOKED: Readonly<Record<string, string>> = {
  "title.marker": `width:fit-content;max-width:100%;margin-inline:var(--w-title-margin,auto);padding-inline:.3em;background:linear-gradient(transparent 56%,${read("title", "fill", "transparent")} 56% 92%,transparent 0);border-radius:${read("title", "corner", "0px")}`,
  "panel.paper":
    "background-image:radial-gradient(color-mix(in srgb,var(--w-ink) 7%,transparent) .7px,transparent .8px);background-size:7px 7px",
  "panel.glow": `background-image:radial-gradient(ellipse at 50% 0,color-mix(in srgb,${read("panel", "line", "var(--w-line)")} 16%,transparent),transparent 62%)`,
  "button.sticker": "font-weight:700",
  "choice.sticker": "rotate:-.25deg",
  "line.hand": `height:8px;border:0;background:${read("line", "line", "var(--w-line)")};mask:${WAVE} repeat-x left center`,
};

const EDGES: Readonly<Record<string, string>> = {
  torn: "clip-path:polygon(0 4px,7% 0,15% 5px,27% 1px,39% 6px,52% 0,64% 4px,76% 1px,88% 6px,100% 2px,99.6% calc(100% - 5px),91% 100%,80% calc(100% - 4px),66% 100%,53% calc(100% - 6px),41% calc(100% - 1px),29% calc(100% - 5px),16% 100%,7% calc(100% - 4px),0 100%)",
  cut: "clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)",
  stars:
    "mask:radial-gradient(9px at 9px 9px,#0000 98%,#000) -9px -9px/100% 100%",
};

const REVEALS: Readonly<Record<string, string>> = {
  fade: "from{opacity:0}",
  slide: "from{opacity:0;translate:0 .8em}",
  flip: "from{opacity:0;transform:perspective(30em) rotateX(80deg)}",
};

const STATES: Readonly<Record<string, string>> = {
  primary:
    "background-color:var(--theme-accent,var(--w-accent));color:var(--theme-accent-ink,var(--w-accent-ink));border-color:var(--theme-button-line,var(--w-accent))",
  selected:
    "outline:3px solid var(--theme-accent,var(--w-accent));outline-offset:1px",
  right: "outline:3px solid var(--theme-good,var(--w-good));outline-offset:1px",
  wrong: "opacity:.62;box-shadow:none",
};

const mark = (icon: string) =>
  `content:"";display:inline-block;flex:none;width:1.2em;height:1.2em;margin-inline:.2em;vertical-align:-.2em;background:${icon} center/contain no-repeat`;

const wears = (theme: Theme) =>
  THINGS.filter((thing) => theme.written.includes(`look.${thing}`));

export function wearAttributes(theme: Theme): Record<string, string> {
  const out: Record<string, string> = { "data-wears": wears(theme).join(" ") };
  for (const thing of wears(theme))
    out[`data-look-${thing}`] = theme.look[thing].look;
  return out;
}

export interface Feel {
  readonly reveal: string;
  readonly celebrate: string;
}

export function feelOf(theme: Theme): Feel {
  const said = (word: string) => (theme.written.includes(`feel.${word}`) ? (theme.feel[word] ?? "none") : "");
  return { reveal: said("reveal"), celebrate: said("celebrate") };
}

export function wearCss(
  theme: Theme,
  wearer: Wearer,
  url: Url,
): string {
  const { root } = wearer;
  const feel = feelOf(theme);
  const at = (thing: string) =>
    `${root}[data-themed] [data-thing="${thing}"][data-thing]`;
  const rules: string[] = [];
  const rule = (selector: string, body: string) =>
    rules.push(`${selector}{${body}}`);
  rule(`${root}[data-themed]`, wearer.base);
  rule(`${root}[data-themed],${root}[data-themed] *`, "scrollbar-width:thin;scrollbar-color:var(--theme-muted,var(--w-line)) transparent");
  for (const thing of wears(theme)) {
    const made = theme.look[thing];
    if (thing === "title") rule(at(thing), TITLE);
    else if (thing === "line") rule(at(thing), RULE);
    else rule(at(thing), box(thing));
    const own = LOOKED[`${thing}.${made.look}`];
    if (own !== undefined) rule(at(thing), own);
    if (made.size !== 1) rule(at(thing), `font-size:${made.size}em`);
    if (made.icon !== "")
      rule(`${at(thing)}::before`, mark(`url("${url(made.icon)}")`));
  }
  if (wears(theme).includes("picture"))
    rule(at("picture"), `padding:${read("picture", "inset", "0px")}`);
  for (const [name, selector] of Object.entries(wearer.states)) {
    const body = STATES[name];
    if (body !== undefined && selector !== "")
      rule(
        `${at(name === "primary" ? "button" : "choice")}:is(${selector})`,
        body,
      );
  }
  const edge = theme.written.includes("shape.edge")
    ? EDGES[theme.shape["edge"] ?? ""]
    : undefined;
  if (edge !== undefined) rule(at("panel"), edge);
  if (theme.written.includes("shape.align"))
    rule(
      `${at("title")},${at("panel")}`,
      `text-align:${theme.shape["align"] === "center" ? "center" : "start"}`,
    );
  if (theme.art["pattern"]?.length)
    rule(
      at("panel"),
      "background-image:var(--theme-pattern);background-size:cover;background-blend-mode:multiply",
    );
  if (theme.art["frame"]?.length)
    rule(
      at("panel"),
      "border-style:solid;border-width:14px;border-image:var(--theme-frame) 30 round",
    );
  if (theme.art["divider"]?.length)
    rule(
      at("line"),
      "height:1.6rem;border:0;mask:none;background:var(--theme-divider) center/contain no-repeat",
    );
  if (theme.art["emblem"]?.length)
    rule(
      `${root}[data-themed] ${wearer.cover}::after`,
      `content:"";position:absolute;inset-block-start:1.2rem;inset-inline-end:1.2rem;width:5rem;height:5rem;background:var(--theme-emblem) center/contain no-repeat;opacity:.55;pointer-events:none`,
    );
  if (theme.art["cover"]?.length)
    rule(
      `${root}[data-themed] ${wearer.cover}::before`,
      `content:"";display:block;flex:none;width:100%;height:min(30vh,14rem);background:var(--theme-cover) center/cover no-repeat`,
    );
  for (const name of Object.keys(theme.icons)) {
    const target = wearer.icons[name];
    if (target !== undefined)
      rule(`${root}[data-themed] ${target}`, mark(`var(--theme-icon-${name})`));
  }
  const reveal = REVEALS[feel.reveal];
  if (reveal !== undefined) {
    const time = 0.4 / (Number(theme.feel["speed"]) || 1);
    rules.push(`@keyframes pq-wear-reveal{${reveal}}`);
    rule(
      `${at("tip")},${at("choice")}:is(${wearer.states["right"] ?? ":target"})`,
      `animation:pq-wear-reveal ${time}s ease-out both`,
    );
  }
  if (feel.celebrate.includes("."))
    rule(
      `${root} ${wearer.confetti}>*`,
      `background:url("${url(feel.celebrate)}") center/contain no-repeat!important;width:1.4em!important;height:1.4em!important`,
    );
  else if (feel.celebrate !== "" && feel.celebrate !== "confetti")
    rule(`${root} ${wearer.confetti}`, "display:none");
  if (feel.celebrate === "glow" && wearer.states["right"])
    rule(
      `${at("choice")}:is(${wearer.states["right"]})`,
      "box-shadow:0 0 1.6em var(--theme-good,var(--w-good))",
    );
  return rules.join("\n");
}
