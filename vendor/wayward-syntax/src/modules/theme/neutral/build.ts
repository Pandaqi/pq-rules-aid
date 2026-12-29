import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { neutralCss, neutralFontCss } from "./neutral.ts";

const read = (name: string) => readFileSync(join(import.meta.dir, name));
const text = read("neutral.theme").toString().replace(/\r\n/g, "\n");

writeFileSync(join(import.meta.dir, "neutral.css"), neutralCss(text));
writeFileSync(join(import.meta.dir, "neutral-font.css"), neutralFontCss(read("figtree-latin.woff2").toString("base64"), read("figtree-latin-ext.woff2").toString("base64")));
