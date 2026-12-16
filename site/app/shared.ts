/** Shared gallery data and small DOM helpers. No page state lives here. */
import { t, translateTag, type Lang } from "./i18n";

export interface GalleryVariant {
  file: string;
  title: string;
  description: string;
  tags: string[];
}

export interface GalleryGame {
  slug: string;
  title: string;
  format: string;
  players: string;
  time: string;
  complexity: string;
  tags: string[];
  nodeCount: number;
  source: string;
  cover?: string;
  file: string;
  direction: string;
  variants?: Record<string, GalleryVariant>;
}

export interface GalleryData {
  games: GalleryGame[];
  heroSlug: string;
}

export interface GameText {
  title: string;
  description: string;
  tags: string[];
  format: string;
}

export interface GameMeta {
  slug: string;
  file: string;
  cover?: string;
  direction: string;
  players: string;
  time: string;
  complexity: string;
  files: Record<string, string>;
  i18n: Record<string, GameText>;
  related?: { slug: string; titles: Record<string, string>; cover?: string }[];
}

let lang: Lang = "en";

export function currentLang(): Lang {
  return lang;
}

export function setCurrentLang(next: Lang): void {
  lang = next;
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function textOf<T extends HTMLElement = HTMLElement>(id: string): string {
  return byId<T>(id)?.textContent ?? "";
}

/** Change the text of a button or link without removing its icon. */
export function setLabel(element: HTMLElement | null, text: string): void {
  if (!element) return;
  const label = element.querySelector<HTMLElement>("span");
  if (label) label.textContent = text;
  else element.textContent = text;
}

export function readJSON<T>(id: string): T | undefined {
  const element = document.getElementById(id);
  if (!element?.textContent) return undefined;
  try {
    return JSON.parse(element.textContent) as T;
  } catch {
    return undefined;
  }
}

/** Undo the build's `</script` guard. */
export function decodeSource(text: string): string {
  return text.replace(/<\\\/script/gi, "</script").replace(/<\\!--/g, "<!--");
}

export function rangeOf(value: string): { min: number; max: number } {
  const [low, high] = value.split("-").map(Number);
  return { min: low, max: Number.isFinite(high) ? high : low };
}

export function humanRange(value: string): string {
  const { min, max } = rangeOf(value);
  return min === max ? String(min) : `${min}–${max}`;
}

export function localized(game: GalleryGame): GalleryGame {
  const language = currentLang();
  const variant = game.variants?.[language];
  const tags = (variant?.tags ?? game.tags).map((tag) => translateTag(language, tag));
  return { ...game, title: variant?.title ?? game.title, tags };
}

export function complexityLabel(value: string): string {
  return t(currentLang(), `filter.${value}`);
}

export function rangeLabel(game: GalleryGame): string {
  return `${humanRange(game.players)} ${t(currentLang(), "filter.players").toLowerCase()} · ${humanRange(game.time)} ${t(currentLang(), "game.min")} · ${complexityLabel(game.complexity)}`;
}

export function setMetaDescription(text: string): void {
  document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute("content", text);
}
