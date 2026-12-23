/**
 * Build the static gallery into dist-gallery (or GALLERY_OUT).
 *
 * One command, no server, no network: read templates, validate, write pages,
 * copy the raw trees and bundle the app with Bun.build.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { writeCss } from "./css.mjs";
import { buildManifest, GALLERY_DIR } from "./gallery/manifest.mjs";
import {
  relatedFor,
  render404,
  renderGamePage,
  renderIndex,
  renderManifest,
  renderNew,
  renderRobots,
  renderSitemap,
} from "./gallery/render.mjs";

const root = process.cwd();
const out = process.env.GALLERY_OUT ? resolve(root, process.env.GALLERY_OUT) : join(root, "dist-gallery");
const templatesDir = join(root, GALLERY_DIR);

if (!existsSync(templatesDir)) {
  console.error(`No ${GALLERY_DIR}/ folder. Nothing to build.`);
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

function selectedLanguages() {
  const raw = String(process.env.GALLERY_LANGS ?? "").trim();
  if (!raw) return undefined;
  const codes = raw
    .split(",")
    .map((code) => code.trim().toLowerCase())
    .filter(Boolean);
  return new Set(["en", ...codes]);
}

const languages = selectedLanguages();
const manifest = buildManifest(templatesDir);
const { problems } = manifest;
let { records, entries } = manifest;
if (languages) {
  records = records.filter((record) => !record.locale || languages.has(record.locale));
  entries = entries.map((entry) => ({
    ...entry,
    variants: Object.fromEntries(
      Object.entries(entry.variants ?? {}).filter(([code]) => languages.has(code)),
    ),
  }));
}
if (problems.length) {
  console.error(`The gallery build found ${problems.length} problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error("\nFix the templates, then build again.");
  process.exit(1);
}
if (!entries.length) {
  console.error("No templates found.");
  process.exit(1);
}

const warnings = records.flatMap((record) =>
  record.diagnostics
    .filter((diagnostic) => diagnostic.severity === "warning")
    .map((diagnostic) => `${record.file}:${diagnostic.line} ${diagnostic.code}`),
);

function write(relative, contents) {
  const target = join(out, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

// ---- assets ---------------------------------------------------------------

const assets = [
  ["site/tokens.css", "tokens.css"],
  ["site/style.css", "style.css"],
  ["src/theme/style.css", "tree.css"],
  ["site/favicon.svg", "favicon.svg"],
  ["site/og.svg", "og.svg"],
];
for (const [from, to] of assets) {
  const source = join(root, from);
  if (!existsSync(source)) {
    console.error(`Missing asset: ${from}`);
    process.exit(1);
  }
  if (from.endsWith("style.css")) {
    writeCss(source, join(out, to));
  } else {
    cpSync(source, join(out, to));
  }
}

// ---- raw trees ------------------------------------------------------------

for (const record of records) {
  if (!record.entry) continue;
  write(`trees/${record.entry.file}`, record.text);
}

// ---- app bundle -----------------------------------------------------------

const bundle = await Bun.build({
  entrypoints: [join(root, "site/app/main.ts")],
  outdir: out,
  root: join(root, "site"),
  naming: { entry: "app.js", chunk: "app-[hash].js" },
  target: "browser",
  format: "esm",
  splitting: true,
  minify: true,
  sourcemap: "linked",
});
if (!bundle.success) {
  for (const log of bundle.logs) console.error(log);
  console.error("The app bundle failed. The pages were not written.");
  process.exit(1);
}

// ---- pages ----------------------------------------------------------------

const byFile = new Map(records.map((record) => [record.file, record]));
// The hero is the first impression. Prefer a turn with several clear choices,
// so the short view fills the card and stays readable.
const preferredHero = ["wingspan-turn", "carcassonne-turn", "catan-turn"]
  .map((slug) => entries.findIndex((entry) => entry.slug === slug))
  .find((index) => index >= 0);
const heroIndex = preferredHero ?? 0;
const heroEntry = entries[heroIndex];
const heroRecord = heroEntry ? byFile.get(heroEntry.file) : undefined;

write("index.html", renderIndex({ entries, heroEntry, heroSource: heroRecord?.text ?? "" }));

entries.forEach((entry, index) => {
  const record = byFile.get(entry.file);
  write(
    `${entry.slug}/index.html`,
    renderGamePage({
      entry,
      source: record?.text ?? "",
      prev: entries[index - 1],
      next: entries[index + 1],
      related: relatedFor(entries, entry),
    }),
  );
});

write("new/index.html", renderNew());
write("404.html", render404(entries));
write("sitemap.xml", renderSitemap(entries));
write("robots.txt", renderRobots());
write("manifest.json", renderManifest(entries));

// ---- summary --------------------------------------------------------------

const formats = entries.reduce(
  (counts, entry) => {
    counts[entry.format] = (counts[entry.format] ?? 0) + 1;
    return counts;
  },
  {},
);
const appSize = statSync(join(out, "app.js")).size;
const gzipped = gzipSync(readFileSync(join(out, "app.js"))).byteLength;
const chunks = bundle.outputs
  .filter((output) => output.path && output.path.endsWith(".js"))
  .map((output) => relative(out, output.path).split(sep).join("/"));

console.log(`Gallery built in ${out}`);
console.log(`  pages: ${entries.length + 3} (${entries.length} games, home, new tree, 404)`);
console.log(`  formats: ${formats.headings ?? 0} headings, ${formats.outline ?? 0} outline`);
console.log(`  tree languages: ${languages ? [...languages].join(", ") : "all available"}`);
console.log(`  app.js: ${(appSize / 1024).toFixed(1)} KB (${(gzipped / 1024).toFixed(1)} KB gzipped)`);
for (const chunk of chunks.filter((name) => name !== "app.js")) {
  const size = statSync(join(out, chunk)).size;
  console.log(`  ${chunk}: ${(size / 1024).toFixed(1)} KB`);
}
if (warnings.length) {
  console.log(`  warnings: ${warnings.length}`);
  for (const warning of warnings.slice(0, 10)) console.log(`    ${warning}`);
}
console.log("  open: bun run scripts/serve.mjs dist-gallery 4174");
