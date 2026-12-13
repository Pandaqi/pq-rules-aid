import { localeInfo } from "./registry";

/** `de-DE` -> `de`. A regional variant uses the base language. */
export function normalizeLocale(locale: string): string {
  return locale.trim().split("-")[0].toLowerCase();
}

/** The direction comes from the language table, never from a code list. */
export function directionForLocale(locale: string): "ltr" | "rtl" {
  return localeInfo[normalizeLocale(locale)]?.dir ?? "ltr";
}
