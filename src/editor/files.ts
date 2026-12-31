import type { Format } from "../model/types";
import { downloadBlob, nameFor } from "../render";
import { SHARE_HASH_KEY, SHARE_MAX_LENGTH, encodeShare } from "../core/share";

/** Save the current text with the extension that matches its format. */
export function downloadText(text: string, format: Format, title: string): void {
  const extension = format === "headings" ? ".ruletree.md" : ".ruletree";
  downloadBlob(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
    `${nameFor(title)}${extension}`,
  );
}

/** True when the browser copied the text; false when it refused. */
export async function copyText(document: Document, text: string): Promise<boolean> {
  try {
    await document.defaultView?.navigator.clipboard?.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export type ShareOutcome = "shared" | "ready" | "too-large";

/**
 * Put the tree in the URL hash and copy the address. `ready` means the hash is
 * set but the clipboard refused, so the reader can copy the address themselves.
 */
export async function shareText(document: Document, text: string): Promise<ShareOutcome> {
  if (text.length > SHARE_MAX_LENGTH) return "too-large";
  const encoded = encodeShare(text);
  const view = document.defaultView;
  if (!encoded || !view) return "too-large";
  const url = new URL(view.location.href);
  url.hash = `${SHARE_HASH_KEY}=${encoded}`;
  try {
    view.history.replaceState(null, "", url);
    await view.navigator.clipboard?.writeText(url.toString());
    return "shared";
  } catch {
    return "ready";
  }
}

/** Undefined when the file cannot be read as text. */
export async function readFileText(file: File): Promise<string | undefined> {
  try {
    return await file.text();
  } catch {
    return undefined;
  }
}
