import type { Format } from "../model/types";

export interface Draft {
  text: string;
  savedAt: number;
}

export function formatOf(text: string, format?: Format, filename?: string): Format {
  if (format) return format;
  if (filename && /\.(md|markdown)$/i.test(filename)) return "headings";
  if (/^\s*---[\s\S]*?\nformat:\s*headings/m.test(text)) return "headings";
  return "outline";
}

export function storageOf(document: Document): Storage | undefined {
  try {
    return document.defaultView?.localStorage;
  } catch {
    return undefined;
  }
}

export function readDraft(storage: Storage | undefined, key: string): Draft | undefined {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (typeof parsed.text !== "string") return undefined;
    return { text: parsed.text, savedAt: Number(parsed.savedAt) || Date.now() };
  } catch {
    return undefined;
  }
}

export function timeLabel(value: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return new Date(value).toISOString().slice(11, 16);
  }
}
