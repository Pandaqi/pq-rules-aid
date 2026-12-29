import { split, unescape } from "./text.ts";
import type { Key, Setting } from "./types.ts";

const DURATION = /^(\d+:\d\d(:\d\d)?|(\d+(\.\d+)?(ms|h|u|m|s))+)$/;
const YES = /^(yes|true|on|ja)$/i;
const NO = /^(no|false|off|nee)$/i;
const NUMBER = /^-?\d+(\.\d+)?$/;

export const isNumber = (text: string): boolean => NUMBER.test(text) && String(Number(text)) === text;

export function infer(piece: string): unknown {
  if (piece[0] === "\\" && typeof infer(piece.slice(1)) !== "string") return piece.slice(1);
  if (piece === "true") return true;
  if (piece === "false") return false;
  if (piece === "null") return null;
  if (piece === "{}") return {};
  return isNumber(piece) ? Number(piece) : unescape(piece);
}

export const lines = (settings: Setting[]): string[] => settings.flatMap((s) => s.value.split("\n"));

export const items = (settings: Setting[]): string[] =>
  lines(settings).flatMap((line) => split(line, "|")).filter(Boolean);

const rows = (settings: Setting[]) =>
  lines(settings)
    .map((line) => split(line, "|").filter(Boolean).map(unescape))
    .filter((row) => row.length);

export function read(key: Key, settings: Setting[]): unknown {
  const last = settings.at(-1)!.value;
  if (key.is === "list") return items(settings).map(unescape);
  if (key.is === "rows") return rows(settings);
  if (key.is === "pairs") return items(settings).map((item) => split(item, "::").map(unescape));
  if (key.is === "auto") {
    const many = settings.length > 1 || split(last, "|").length > 1;
    return many ? items(settings).map(infer) : infer(last);
  }
  if (key.is === "number" && isNumber(last)) return Number(last);
  if (key.is === "yesno" && (YES.test(last) || NO.test(last))) return YES.test(last);
  return unescape(last);
}

const TESTS: Partial<Record<Key["is"], [(v: string) => boolean, string, (v: string) => string]>> = {
  number: [(v) => NUMBER.test(v), "is not a number", () => "Write digits only, such as 3 or 2.5"],
  yesno: [(v) => YES.test(v) || NO.test(v), "is not yes or no", () => "Write yes or no"],
  duration: [
    (v) => DURATION.test(v),
    "needs a unit: tools disagree on bare numbers",
    (v) => (NUMBER.test(v) ? `Write ${v}s or ${v}m` : "Write 90s, 20m or 1h30m"),
  ],
  date: [(v) => /^\d{4}-\d\d-\d\d$/.test(v), "is not a date", () => "Write 2026-12-28"],
  color: [(v) => /^(#([0-9a-f]{3,4}){1,2}|[a-z]+(\(.*\))?)$/i.test(v), "is not a colour", () => "Write #1f5c40"],
};

export function wrong(key: Key, value: string): [string, string] | undefined {
  if (value === "") return undefined;
  if (key.is === "choice" && key.choices && !key.choices.includes(value.toLowerCase()))
    return [`"${value}" is not one of the choices`, `Write one of: ${key.choices.join(", ")}`];
  const test = TESTS[key.is];
  if (test && !test[0](value)) return [`"${value}" ${test[1]}`, test[2](value)];
  return undefined;
}
