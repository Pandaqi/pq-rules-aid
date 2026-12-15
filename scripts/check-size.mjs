/**
 * Keep the codebase readable: one code file at most 500 lines, one folder at
 * most 12 entries. Generated output, docs, fixtures and dependency folders are
 * not code.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOTS = ["src", "site", "scripts", "tests"];
const CODE = /\.(?:ts|mts|js|mjs|cjs|css)$/;
const SKIP = new Set([
  "node_modules",
  "dist",
  "dist-gallery",
  ".vitepress",
  ".freebuff",
  ".git",
]);
// Locale tables are data: one file per language, so the entry count grows with
// every language we ship. Their line count still counts.
const DATA_FOLDERS = new Set([
  "src/i18n/global",
  "src/i18n/messages",
  "site/app/locales",
]);
const MAX_LINES = 500;
const MAX_ENTRIES = 12;

function folderKey(directory) {
  return relative(process.cwd(), directory).split(sep).join("/");
}

const files = [];
const folders = [];

function walk(directory) {
  const entries = readdirSync(directory).filter((name) => !name.startsWith("."));
  if (!DATA_FOLDERS.has(folderKey(directory))) folders.push({ directory, count: entries.length });
  for (const name of entries) {
    const full = join(directory, name);
    if (statSync(full).isDirectory()) {
      if (!SKIP.has(name)) walk(full);
    } else if (CODE.test(name)) {
      files.push(full);
    }
  }
}

for (const root of ROOTS) walk(root);

const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  if (lines > MAX_LINES) {
    problems.push(`${relative(process.cwd(), file)} has ${lines} lines (max ${MAX_LINES})`);
  }
}
for (const { directory, count } of folders) {
  if (count > MAX_ENTRIES) {
    problems.push(
      `${relative(process.cwd(), directory)} has ${count} entries (max ${MAX_ENTRIES})`,
    );
  }
}

if (problems.length) {
  console.error("Size rule violations:");
  for (const problem of problems) console.error(`  ${problem}`);
  console.error("\nSplit by responsibility, not by cutting a file in half.");
  process.exit(1);
}

console.log(
  `Size check passed: ${files.length} code files <= ${MAX_LINES} lines, ${folders.length} folders <= ${MAX_ENTRIES} entries.`,
);
