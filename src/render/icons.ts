/** Built-in 24×24 line icons. No icon font and no dependency. */
export const ICON_PATHS: Record<string, string[]> = {
  start: ["M8 5 L19 12 L8 19 Z"],
  end: ["M6 6 H18 V18 H6 Z"],
  person: ["M12 5 A3 3 0 1 0 12 11 A3 3 0 1 0 12 5", "M5 20 C5 16 8.5 14 12 14 C15.5 14 19 16 19 20"],
  question: ["M9 9 A3 3 0 1 1 13 11.5 C12 12 12 13 12 14", "M12 18 H12.01"],
  warning: ["M12 4 L21 20 H3 Z", "M12 10 V14", "M12 17 H12.01"],
  info: ["M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3", "M12 11 V16", "M12 8 H12.01"],
  check: ["M4 12 L9 17 L20 6"],
  cross: ["M6 6 L18 18", "M18 6 L6 18"],
  arrow: ["M4 12 H20", "M14 6 L20 12 L14 18"],
};

export function iconPaths(token: string): string[] | undefined {
  return ICON_PATHS[token];
}

const SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;
const TOKEN = /^[a-z][a-z0-9-]*$/;

/** A token is a built-in icon; anything else may be an image URL. */
export function isIconUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (SCHEME.test(trimmed)) return true;
  if (trimmed.startsWith("/") || trimmed.startsWith("./") || trimmed.startsWith("../")) return true;
  return !TOKEN.test(trimmed);
}

/** Only http(s), data:image and relative URLs reach an <image>. */
export function safeImageUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const match = SCHEME.exec(trimmed);
  if (!match) return trimmed;
  const scheme = match[1].toLowerCase();
  if (scheme === "http" || scheme === "https") return trimmed;
  if (scheme === "data" && /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml)[;,]/.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}
