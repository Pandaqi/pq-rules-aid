/**
 * Text share links: `#pq-tree=<base64url(utf8 text)>`. No dependency, no
 * compression. Anything above the limit is refused instead of half-working.
 */
export const SHARE_HASH_KEY = "pq-tree";
export const SHARE_MAX_LENGTH = 8000;

function bytesToBinary(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index++) {
    binary += String.fromCharCode(bytes[index]);
  }
  return binary;
}

function binaryToBytes(binary: string): Uint8Array {
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Encode text for a URL fragment, or undefined when it is too large. */
export function encodeShare(text: string): string | undefined {
  if (text.length > SHARE_MAX_LENGTH) return undefined;
  try {
    const bytes = new TextEncoder().encode(text);
    const binary = bytesToBinary(bytes);
    const base64 =
      typeof btoa === "function"
        ? btoa(binary)
        : (globalThis as { Buffer?: { from(input: string, encoding: string): { toString(encoding: string): string } } })
            .Buffer?.from(binary, "binary")
            .toString("base64") ?? "";
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  } catch {
    return undefined;
  }
}

/** Decode a share value, or undefined when it is broken or too large. */
export function decodeShare(value: string): string | undefined {
  if (!value || value.length > SHARE_MAX_LENGTH * 1.4) return undefined;
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary =
      typeof atob === "function"
        ? atob(padded)
        : (globalThis as { Buffer?: { from(input: string, encoding: string): { toString(encoding: string): string } } })
            .Buffer?.from(padded, "base64")
            .toString("binary") ?? "";
    if (!binary) return undefined;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(binaryToBytes(binary));
    return text.length > SHARE_MAX_LENGTH ? undefined : text;
  } catch {
    return undefined;
  }
}

/** True when a hash carries a `pq-tree` value. */
export function hashHasShare(hash: string): boolean {
  return searchValue(hash) !== undefined;
}

/** Read the shared text from a `location.hash`, or undefined. */
export function readShare(hash: string): string | undefined {
  const value = searchValue(hash);
  if (value === undefined) return undefined;
  return decodeShare(value);
}

function searchValue(hash: string): string | undefined {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return undefined;
  const params = new URLSearchParams(raw);
  const value = params.get(SHARE_HASH_KEY);
  return value === null ? undefined : value;
}

/** A short stable key for a document, used for drafts. */
export function hashText(text: string): string {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
