export type Rgb = [number, number, number];

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c: number) => Math.min(1, Math.max(0, c));

function hex(color: string): Rgb | undefined {
  const found = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  if (!found) return undefined;
  const full = found.length === 3 ? found.replace(/./g, "$&$&") : found;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as Rgb;
}

const amount = (text: string, whole: number) => (text.endsWith("%") ? (parseFloat(text) / 100) * whole : parseFloat(text));

function oklch(l: number, chroma: number, hue: number): Rgb {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((c) => clamp(gamma(clamp(c)))) as Rgb;
}

export function rgb(color: string): Rgb | undefined {
  const call = /^(rgb|oklch)a?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+)(%|deg)?\s*\)$/i.exec(color);
  if (!call) return hex(color);
  const [, kind, one, two, three, unit = ""] = call;
  if (kind!.toLowerCase() === "oklch") return oklch(amount(one!, 1), amount(two!, 0.4), parseFloat(three!));
  return [one!, two!, three! + unit].map((v) => clamp(amount(v, 255) / 255)) as Rgb;
}

export function light(color: Rgb): number {
  const [r, g, b] = color.map(linear) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(one: string, two: string): number | undefined {
  const a = rgb(one);
  const b = rgb(two);
  if (!a || !b) return undefined;
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

export function mix(from: string, to: string, part: number): string {
  const a = rgb(from)!;
  const b = rgb(to)!;
  return "#" + a.map((c, i) => Math.round((c + (b[i]! - c) * part) * 255).toString(16).padStart(2, "0")).join("");
}
