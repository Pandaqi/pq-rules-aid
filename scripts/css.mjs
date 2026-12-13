/** Join a small CSS manifest into the one file that a page loads. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

export function inlineCss(file) {
  const source = readFileSync(file, "utf8");
  return source.replace(/@import\s+["']([^"']+)["'];?[^\n]*\n?/g, (_match, relative) => {
    const full = resolve(dirname(file), relative);
    return `/* ${relative} */\n${inlineCss(full)}\n`;
  });
}

export function writeCss(file, out) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, inlineCss(file));
}
