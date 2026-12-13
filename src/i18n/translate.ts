import type { Diagnostic } from "../model/types";
import type { Messages } from "./types";
import { en } from "./messages/en";
import { LOCALES, localeInfo, localeLoaders } from "./registry";
import { normalizeLocale } from "./direction";
import { formatMessage } from "./format";

/** Tables that are in memory now. English is always there. */
export const messages: Record<string, Messages> = { en };

const pending = new Map<string, Promise<Messages>>();

/**
 * The table for a locale, or English while it loads. English is the only table
 * in the default bundle; every other table is a lazy chunk.
 */
export function getMessages(locale?: string): Messages {
  if (!locale) return en;
  return messages[normalizeLocale(locale)] ?? en;
}

export function isMessagesLoaded(locale?: string): boolean {
  if (!locale) return true;
  return messages[normalizeLocale(locale)] !== undefined;
}

/** Load one table on demand and cache it. An unknown code stays English. */
export function loadMessages(locale?: string): Promise<Messages> {
  if (!locale) return Promise.resolve(en);
  const code = normalizeLocale(locale);
  const cached = messages[code];
  if (cached) return Promise.resolve(cached);
  const loader = localeLoaders[code];
  if (!loader) return Promise.resolve(en);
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
      return en;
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
}

/** The name for a picker, without loading the table when it can be avoided. */
export function localeName(code: string): string {
  const normalized = normalizeLocale(code);
  return localeInfo[normalized]?.name ?? messages[normalized]?.name ?? code;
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

/** Look up a dotted key, fall back to English, then show the key. */
export function translate(
  messages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template = messages.strings[key] ?? en.strings[key] ?? key;
  return formatMessage(template, params);
}

/** The localized diagnostic text; the parser's English message is the fallback. */
export function formatDiagnostic(diagnostic: Diagnostic, messages: Messages): string {
  const template = messages.codes[diagnostic.code] ?? en.codes[diagnostic.code];
  if (!template) return diagnostic.message;
  return formatMessage(template, diagnostic.params);
}
