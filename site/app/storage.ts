/** Local-only lists: favorite trees and the trees this reader opened. */
const FAVORITES_KEY = "pq-gallery:favorites";
const RECENT_KEY = "pq-gallery:recent";
const RECENT_LIMIT = 8;

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string" && !!value);
  } catch {
    return [];
  }
}

function writeList(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Private mode: the list lasts for this page only.
  }
}

export function readFavorites(): string[] {
  return readList(FAVORITES_KEY);
}

export function isFavorite(slug: string): boolean {
  return readFavorites().includes(slug);
}

/** Add or remove one tree; returns the new list. */
export function toggleFavorite(slug: string): string[] {
  const current = readFavorites();
  const next = current.includes(slug)
    ? current.filter((value) => value !== slug)
    : [...current, slug];
  writeList(FAVORITES_KEY, next);
  return next;
}

export function readRecent(): string[] {
  return readList(RECENT_KEY);
}

export function rememberVisit(slug: string): void {
  if (!slug) return;
  const next = [slug, ...readRecent().filter((value) => value !== slug)].slice(
    0,
    RECENT_LIMIT,
  );
  writeList(RECENT_KEY, next);
}

export function clearRecent(): void {
  writeList(RECENT_KEY, []);
}
