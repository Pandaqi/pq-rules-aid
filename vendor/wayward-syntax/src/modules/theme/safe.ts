const CALLS = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)$/i;

export function safeColor(value: string): boolean {
  if (/^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(value)) return true;
  if (!/^[a-z-]+\([a-z0-9#%.,\s/+()-]*\)$/i.test(value)) return false;
  let depth = 0;
  for (const sign of value) {
    depth += Number(sign === "(") - Number(sign === ")");
    if (depth < 0) return false;
  }
  return !depth && [...value.matchAll(/([a-z-]*)\(/gi)].every((call) => CALLS.test(call[1]!));
}

export const safeFile = (value: string): boolean => !/^\s*([a-z][a-z0-9+.-]*:|\/\/)|[\\\x00-\x1f]/i.test(value);

export function leavesFolder(path: string): boolean {
  if (/^\s*(\/(?!\/)|[a-z]:)/i.test(path)) return true;
  let depth = 0;
  for (const part of path.replace(/%2e/gi, ".").split(/[?#]/)[0]!.split("/")) {
    if (part === "..") depth -= 1;
    else if (part && part !== ".") depth += 1;
    if (depth < 0) return !/^\s*([a-z][a-z0-9+.-]*:|\/\/)/i.test(path);
  }
  return false;
}

export const OWN_FOLDER = "Copy the file into the theme's folder";

export const safeLength = (value: string): boolean =>
  /^-?(\d*\.)?\d+(px|rem|em|ch|%|vw|vh)?( +-?(\d*\.)?\d+(px|rem|em|%)?){0,3}$/.test(value);

export const safeWord = (value: string): boolean => /^[\w.-]+$/.test(value);

export const quote = (value: string): string =>
  `"${value.replace(/["\\<>\x00-\x1f]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `)}"`;
