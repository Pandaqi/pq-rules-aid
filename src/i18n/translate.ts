import type { Diagnostic } from "../model/types";
import type { Messages } from "./types";
import { en } from "./messages/en";
import { formatMessage } from "./format";

export function mergeMessages(base: Messages, patch?: Partial<Messages>): Messages {
  if (!patch) return base;
  return {
    locale: patch.locale ?? base.locale,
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
