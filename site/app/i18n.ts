/**
 * Gallery UI text and the language switch. Each language is a lazy chunk.
 * English is the base and the fallback; the tree uses the library table.
 */
import { PAGE_LOCALES, pageLoaders } from "./locales.generated";
import type { PageTable } from "./locales/types";

export type Lang = string;

const cache = new Map<string, PageTable>();

function known(value: string | null | undefined): Lang | undefined {
  if (!value) return undefined;
  const base = value.split("-")[0].toLowerCase();
  return PAGE_LOCALES.some((locale) => locale.code === base) ? base : undefined;
}

export function isLang(value: string | null | undefined): value is Lang {
  return known(value) !== undefined;
}

export function localeName(code: string): string {
  return PAGE_LOCALES.find((locale) => locale.code === code)?.name ?? code;
}

/** Load one page table. An unknown or broken code falls back to English. */
export async function loadLang(lang: string): Promise<PageTable> {
  const code = lang.split("-")[0].toLowerCase();
  const cached = cache.get(code);
  if (cached) return cached;
  const loader = pageLoaders[code];
  if (!loader) return loadLang("en");
  try {
    const table = await loader();
    cache.set(code, table);
    return table;
  } catch (error) {
    if (code !== "en") return loadLang("en");
    throw error;
  }
}

export function t(lang: Lang, key: string, values: Record<string, string | number> = {}): string {
  const template =
    cache.get(lang)?.strings[key] ?? cache.get("en")?.strings[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    values[name] === undefined ? match : String(values[name]),
  );
}

/** Tags are metadata, so they get a small dictionary instead of a full tree file. */
export function translateTag(lang: Lang, tag: string): string {
  const dictionary = cache.get(lang)?.tags;
  return dictionary?.[tag.trim().toLowerCase()] ?? tag;
}

const STORAGE_KEY = "pq-gallery:lang";

export function getLang(): Lang {
  const query = known(new URLSearchParams(location.search).get("lang"));
  if (query) return query;
  try {
    const stored = known(localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Private mode: keep going with the browser language.
  }
  // A visitor who never chose a language gets the language of their browser,
  // when this site has it. The English HTML is only the no-JavaScript fallback.
  for (const hint of [...(navigator.languages ?? []), navigator.language]) {
    const code = known(hint);
    if (code) return code;
  }
  return known(document.documentElement.lang) ?? "en";
}

/**
 * Change the language. The table loads first, so every listener can render
 * with the new text at once.
 */
export async function setLang(lang: Lang): Promise<void> {
  const table = await loadLang(lang);
  const code = table.code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  const url = new URL(location.href);
  if (code === "en") url.searchParams.delete("lang");
  else url.searchParams.set("lang", code);
  history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  document.documentElement.lang = code;
  document.documentElement.dataset.lang = code;
  window.dispatchEvent(new CustomEvent("pq:language", { detail: { lang: code } }));
}

export function onLanguage(callback: (lang: Lang) => void): () => void {
  const listener = (event: Event): void => {
    const detail = (event as CustomEvent<{ lang: Lang }>).detail;
    callback(detail?.lang ?? getLang());
  };
  window.addEventListener("pq:language", listener);
  return () => window.removeEventListener("pq:language", listener);
}

export function applyStaticLanguage(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = element.dataset.i18n;
    if (key) element.textContent = t(lang, key);
  }
  for (const element of document.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]")) {
    const key = element.dataset.i18nPlaceholder;
    if (key) element.placeholder = t(lang, key);
  }
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-aria-label]")) {
    const key = element.dataset.i18nAriaLabel;
    if (key) element.setAttribute("aria-label", t(lang, key));
  }
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-title]")) {
    const key = element.dataset.i18nTitle;
    if (key) element.title = t(lang, key);
  }
  const toggle = document.getElementById("lang-toggle") as HTMLSelectElement | null;
  if (toggle) toggle.value = lang;
}
