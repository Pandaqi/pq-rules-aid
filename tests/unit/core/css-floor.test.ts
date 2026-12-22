import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../../..");

function cssFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...cssFiles(full));
    else if (entry.name.endsWith(".css")) files.push(full);
  }
  return files;
}

describe("CSS floor", () => {
  test("theme and site CSS avoid color-mix(), @container and container-type", () => {
    const files = [
      ...cssFiles(join(ROOT, "src/theme")),
      ...cssFiles(join(ROOT, "site/styles")),
      join(ROOT, "site/style.css"),
      join(ROOT, "site/tokens.css"),
    ];
    const offenders: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      if (/color-mix\s*\(/.test(source)) offenders.push(`${file}: color-mix()`);
      if (/@container\b/.test(source)) offenders.push(`${file}: @container`);
      if (/container-type\s*:/.test(source)) offenders.push(`${file}: container-type`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("Pandaqi theme", () => {
  test("every colour follows a page token, so dark mode never leaves a light fill", () => {
    const source = readFileSync(join(ROOT, "src/theme/parts/tokens.css"), "utf8");
    const block = source.slice(source.indexOf('.pq-tree[data-theme="pandaqi"] {'));
    const declarations = block.slice(0, block.indexOf("}")).split(";");
    const fixed = declarations.filter((line) => /^\s*--pq-tree-[\w-]+:\s*(#|rgb)/m.test(line));
    expect(fixed).toEqual([]);
  });
});
