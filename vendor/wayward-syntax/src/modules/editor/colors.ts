const TEXT = {
  accent: ["#175c8f", "#93caf6"],
  second: ["#8a4513", "#e8b17c"],
  bad: ["#a8221b", "#ffa79e"],
  warn: ["#6e4b00", "#ecc263"],
};

const SITE = 40;
const STRONG = 55;

const fallback = (name: string) => `light-dark(${TEXT[name as keyof typeof TEXT].join(",")})`;
const mixed = (first: string, share: number, second: string) => `color-mix(in srgb,${first} ${share}%,${second})`;

const names = Object.keys(TEXT);

const site = [...names.filter((name) => name !== "warn"), "muted"]
  .map((name) => `--ws-site-${name}:${mixed(`var(--theme-${name})`, SITE, "var(--ws-ink)")}`)
  .concat(`--ws-site-warn:${mixed("#b58900", SITE, "var(--theme-ink)")}`)
  .join(";");

const own = (name: string, value: string) => `--ws-${name}:var(--ws-site-${name},${value})`;

const normal = names.map((name) => own(name, fallback(name))).join(";");
const strong = names.map((name) => own(name, mixed(fallback(name), STRONG, "var(--ws-ink)"))).join(";");

const tint = (name: string) => `--ws-${name}-tint:${mixed(`var(--ws-${name})`, 10, "var(--ws-paper)")}`;

export const colors = `
.ws-editor{--ws-paper:var(--theme-paper,Canvas);--ws-ink:var(--theme-ink,CanvasText);--ws-surface:var(--theme-surface,${mixed("var(--ws-ink)", 4, "var(--ws-paper)")});--ws-line:var(--theme-line,${mixed("var(--ws-ink)", 24, "var(--ws-paper)")});${site};${own("muted", mixed("var(--ws-ink)", 78, "var(--ws-paper)"))};${normal};${tint("bad")};${tint("warn")}}
@media (prefers-contrast:more){.ws-editor{${own("muted", "var(--ws-ink)")};${strong}}}
`;
