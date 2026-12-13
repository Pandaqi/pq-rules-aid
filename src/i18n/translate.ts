import type { Diagnostic } from "../model/types";
import type { Messages } from "./types";
import { LOCALES, localeInfo, localeLoaders } from "./registry";
import { normalizeLocale } from "./direction";
import { formatMessage } from "./format";

/**
 * Tables that are in memory now. The cache starts empty: every language,
 * English included, arrives as a lazy chunk.
 */
export const messages: Record<string, Messages> = {};

const EMPTY_UI = {
  treeLabel: "",
  empty: "",
  errorCount: "",
  warningCount: "",
  printHint: "",
  pngBlocked: "",
};

/** The shape a caller sees before a table arrives. It contains no text. */
function emptyMessages(locale: string): Messages {
  return {
    locale,
    name: "",
    dir: "ltr",
    codes: {},
    strings: {},
    ui: { ...EMPTY_UI },
  };
}

const pending = new Map<string, Promise<Messages>>();
const registrations = new Set<(code: string) => void>();

/** Called when a host script registers a table after a diagram was built. */
export function onMessagesRegistered(listener: (code: string) => void): () => void {
  registrations.add(listener);
  return () => {
    registrations.delete(listener);
  };
}

/** A shipped or registered language, else "". A regional code uses its base. */
export function matchLocale(hint?: string | null): string {
  const code = normalizeLocale(hint ?? "");
  return code && localeInfo[code] ? code : "";
}

/** The language to use when a hint matches nothing. English when it exists. */
export function fallbackLocale(): string {
  if (localeInfo.en) return "en";
  return Object.keys(localeInfo)[0] ?? "en";
}

/** A usable language: the matching shipped code, else the fallback. */
export function resolveLocale(locale?: string): string {
  return matchLocale(locale) || fallbackLocale();
}

/** The first shipped language in a list of hints, else the fallback. */
export function preferLocale(hints: Array<string | null | undefined>): string {
  for (const hint of hints) {
    const code = matchLocale(hint);
    if (code) return code;
  }
  return fallbackLocale();
}

/** The loaded table for a locale, or an empty table while it loads. */
export function getMessages(locale?: string): Messages {
  const code = normalizeLocale(locale ?? "");
  return messages[code] ?? emptyMessages(code);
}

export function isMessagesLoaded(locale?: string): boolean {
  if (!locale) return false;
  return messages[normalizeLocale(locale)] !== undefined;
}

/**
 * Load one table on demand and cache it. An unknown code loads the fallback
 * language. A failed request resolves to an empty table, so a broken chunk
 * never blocks the tree.
 */
export function loadMessages(locale?: string): Promise<Messages> {
  const requested = normalizeLocale(locale ?? "");
  const code = matchLocale(requested) || fallbackLocale();
  const cached = messages[code];
  if (cached) return Promise.resolve(cached);
  const loader = localeLoaders[code];
  if (!loader) return Promise.resolve(emptyMessages(code));
  const running = pending.get(code);
  if (running) return running;
  const request = loader()
    .then((table) => {
      messages[code] = table;
      pending.delete(code);
      return table;
    })
    .catch(() => {
      pending.delete(code);
      return emptyMessages(code);
    });
  pending.set(code, request);
  return request;
}

/**
 * Add a table that a host already has, for example a language script next to
 * the all-in-one browser build. The picker learns about it at once.
 */
export function registerMessages(table: Messages): void {
  if (!table?.locale) return;
  const code = normalizeLocale(table.locale);
  messages[code] = table;
  if (!LOCALES.includes(code)) LOCALES.push(code);
  localeInfo[code] = { code, name: table.name, dir: table.dir };
  for (const listener of registrations) listener(code);
}

/** The name for a picker, without loading the table when it can be avoided. */
export function localeName(code: string): string {
  const normalized = normalizeLocale(code);
  return localeInfo[normalized]?.name ?? messages[normalized]?.name ?? normalized;
}

export function mergeMessages(base: Messages, patch?: Partial<Messages>): Messages {
  if (!patch) return base;
  return {
    locale: patch.locale ?? base.locale,
    name: patch.name ?? base.name,
    dir: patch.dir ?? base.dir,
    codes: { ...base.codes, ...patch.codes },
    strings: { ...base.strings, ...patch.strings },
    ui: { ...base.ui, ...patch.ui },
  };
}

/**
 * Look up a dotted key. A missing key returns an empty string: the system
 * never falls back to a language that the page did not ask for.
 */
export function translate(
  messages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template = messages.strings[key];
  return template ? formatMessage(template, params) : "";
}

/** The localized diagnostic text, or the stable diagnostic code. */
export function formatDiagnostic(diagnostic: Diagnostic, messages: Messages): string {
  const template = messages.codes[diagnostic.code];
  if (!template) return diagnostic.code;
  return formatMessage(template, diagnostic.params);
}
