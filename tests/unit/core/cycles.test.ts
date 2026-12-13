import { expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const SRC = join(import.meta.dir, "../../../src");

function allFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...allFiles(full));
    else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) files.push(full);
  }
  return files;
}

/** Runtime module specifiers; type-only imports are erased and cannot cycle. */
function edges(file: string): string[] {
  const source = readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "")
    .replace(/^\s*(?:import|export)\s+type\b[\s\S]*?;\s*$/gm, "");
  const found: string[] = [];
  for (const pattern of [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s+["']([^"']+)["']/g,
  ]) {
    for (const match of source.matchAll(pattern)) {
      const specifier = match[1];
      if (!specifier.startsWith(".")) continue;
      const base = resolve(dirname(file), specifier);
      const target = [`${base}.ts`, join(base, "index.ts")].find((candidate) =>
        existsSync(candidate),
      );
      if (target) found.push(target);
    }
  }
  return found;
}

test("the source module graph has no runtime cycles", () => {
  const files = allFiles(SRC);
  const graph = new Map(files.map((file) => [file, edges(file)]));
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[] = [];

  const visit = (file: string): void => {
    state.set(file, 1);
    stack.push(file);
    for (const next of graph.get(file) ?? []) {
      if (!graph.has(next)) continue;
      const seen = state.get(next) ?? 0;
      if (seen === 0) visit(next);
      else if (seen === 1) {
        const start = stack.indexOf(next);
        cycles.push(
          [...stack.slice(start), next].map((entry) => relative(SRC, entry)).join(" -> "),
        );
      }
    }
    stack.pop();
    state.set(file, 2);
  };

  for (const file of files) {
    if ((state.get(file) ?? 0) === 0) visit(file);
  }
  expect(cycles).toEqual([]);
});
