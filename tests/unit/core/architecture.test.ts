import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const SRC = join(import.meta.dir, "../../../src");

/** Modules that must never meet. One entry per island. */
const FORBIDDEN: Record<string, string[]> = {
  model: ["parser", "layout", "render", "interact", "core", "presets", "rulebook", "editor", "auto", "index", "global"],
  i18n: ["parser", "layout", "render", "interact", "core", "presets", "rulebook", "editor", "auto", "index", "global"],
  parser: ["layout", "render", "interact", "editor", "core", "presets"],
  layout: ["render", "interact", "editor", "parser", "core"],
  render: ["parser", "interact", "editor"],
  interact: ["parser", "editor"],
  // src/core holds what a work needs without a browser, so it reads with the parser;
  // entries/core.ts stays free of it (see below).
  core: ["presets", "rulebook", "editor"],
  presets: ["rulebook", "editor"],
  index: ["editor", "rulebook"],
  rulebook: ["editor"],
  editor: ["rulebook"],
  auto: ["editor", "rulebook"],
  global: ["editor", "rulebook"],
};

function allFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...allFiles(full));
    else if (entry.name.endsWith(".ts")) files.push(full);
  }
  return files;
}

function moduleOf(file: string): string {
  const rel = relative(SRC, file);
  const parts = rel.split(sep);
  // Public entries keep their own island name (`core`, `index`, `auto`, ...).
  if (parts[0] === "entries") return parts[1].replace(/\.ts$/, "");
  return parts.length === 1 ? parts[0].replace(/\.ts$/, "") : parts[0];
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

function specifiers(source: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']/g,
    /\bimport\s+["']([^"']+)["']/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

const files = allFiles(SRC);

describe("island rules", () => {
  test("no module imports a forbidden module", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const from = moduleOf(file);
      const forbidden = FORBIDDEN[from];
      if (!forbidden) continue;
      const source = readFileSync(file, "utf8");
      for (const spec of specifiers(source)) {
        if (!spec.startsWith(".")) continue;
        const absolute = resolve(dirname(file), spec);
        const rel = relative(SRC, absolute);
        if (rel.startsWith("..")) continue;
        const to = rel.split(sep)[0] === rel ? rel.replace(/\.ts$/, "") : rel.split(sep)[0];
        if (forbidden.includes(to)) {
          offenders.push(`${relative(SRC, file)} imports ${spec} (${to})`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  test("the package imports nothing from the gallery or templates", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const source = stripComments(readFileSync(file, "utf8"));
      for (const spec of specifiers(source)) {
        if (/(^|\/)(site|templates)\//.test(spec)) {
          offenders.push(`${relative(SRC, file)} imports ${spec}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  test("the core has no parser and no preset", () => {
    const core = readFileSync(join(SRC, "entries", "core.ts"), "utf8");
    expect(specifiers(core).some((spec) => spec.includes("parser"))).toBe(false);
    expect(specifiers(core).some((spec) => spec.includes("preset"))).toBe(false);
  });

  test("the parser and the model use no DOM globals", () => {
    for (const file of files) {
      const module = moduleOf(file);
      if (module !== "parser" && module !== "model") continue;
      const source = stripComments(readFileSync(file, "utf8"));
      expect(source).not.toMatch(/\bdocument\s*\./);
      expect(source).not.toMatch(/\bwindow\s*\./);
    }
  });
});
