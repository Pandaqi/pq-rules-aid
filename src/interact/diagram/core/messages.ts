import { normalizeLocale } from "../../../i18n/direction";
import { matchLocale, preferLocale, resolveLocale, translate } from "../../../i18n/translate";
import type { Messages } from "../../../i18n/types";
import { windowOf } from "./dom";
import type { DiagramState } from "./types";

/** The fields that locale selection needs; no chrome yet. */
export type LocaleSeed = Pick<
  DiagramState,
  "options" | "doc" | "document" | "preset" | "customMessages" | "messages"
>;

export function mergeMessagePatches(
  base?: Partial<Messages>,
  override?: Partial<Messages>,
): Partial<Messages> | undefined {
  if (!base) return override;
  if (!override) return base;
  return {
    ...base,
    ...override,
    codes: { ...base.codes, ...override.codes },
    strings: { ...base.strings, ...override.strings },
    ui: { ...base.ui, ...override.ui },
  } as Partial<Messages>;
}

export function definedValues<T extends object>(source: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) (result as Record<string, unknown>)[key] = value;
  }
  return result;
}

export function titleText(core: DiagramState): string {
  return (
    core.title ??
    core.options.title ??
    core.doc.meta.title ??
    core.messages.ui.treeLabel ??
    ""
  );
}

export function t(
  core: DiagramState,
  key: string,
  params?: Record<string, string | number>,
): string {
  return translate(core.messages, key, params);
}

/** True when the host declared a table for this code. */
export function customTableFor(core: LocaleSeed, code: string): boolean {
  const custom = normalizeLocale(core.customMessages?.locale ?? "");
  return !!custom && custom === normalizeLocale(code);
}

/** A shipped or host-supplied code; anything else becomes the fallback. */
export function localeFor(core: LocaleSeed, code: string): string {
  const normalized = normalizeLocale(code || "");
  if (matchLocale(normalized)) return normalized;
  if (customTableFor(core, normalized)) return normalized;
  if (core.options.locales?.some((value) => normalizeLocale(value) === normalized)) {
    return normalized;
  }
  return resolveLocale(normalized);
}

/** The locale from the host, the document, the page, or the browser. */
export function preferredLocale(core: LocaleSeed): string {
  const explicit =
    core.options.locale ??
    core.doc.meta.locale ??
    core.document.documentElement?.lang ??
    core.preset?.defaults?.locale;
  if (explicit) return localeFor(core, explicit);
  const navigator = windowOf(core).navigator;
  return preferLocale([...(navigator?.languages ?? []), navigator?.language]);
}
