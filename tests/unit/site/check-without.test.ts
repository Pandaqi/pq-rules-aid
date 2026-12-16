import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../../..");
const SCRIPT = join(ROOT, "scripts/check-without-rules-aid.mjs");
const EN_MESSAGES = join(ROOT, "src/i18n/messages/en.ts");
const temporary: string[] = [];

function folder(): string {
  const dir = mkdtempSync(join(tmpdir(), "pq-without-"));
  temporary.push(dir);
  return dir;
}

function run(target?: string) {
  return Bun.spawnSync([process.execPath, "run", SCRIPT, ...(target ? [target] : [])], {
    cwd: ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
}

afterAll(() => {
  for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
});

describe("without-rules-aid build check", () => {
  test("passes a clean build folder", () => {
    const dir = folder();
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>Game Buddy</title>");
    writeFileSync(join(dir, "app.js"), "export const gameBuddy = true;");
    const result = run(dir);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString()).toContain("OK: scanned 2 file(s)");
  });

  test("fails when a tree chunk file name leaks", () => {
    const dir = folder();
    mkdirSync(join(dir, "chunks"));
    writeFileSync(join(dir, "chunks/TurnGuide-abc.js"), "export const clean = true;");
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toContain("chunks/TurnGuide-abc.js");
  });

  test("fails when library strings or tree chunks leak into code", () => {
    const dir = folder();
    writeFileSync(
      join(dir, "app.js"),
      'import { RulesAid } from "@pandaqi/pq-rules-aid";\nexport const css = ".pq-node{}";\n',
    );
    mkdirSync(join(dir, "assets/trees"), { recursive: true });
    writeFileSync(join(dir, "assets/trees/wingspan-turn.de.ruletree"), "Start\n");
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    const err = result.stderr.toString();
    expect(err).toContain("app.js:1");
    expect(err).toContain("pq-rules-aid");
    expect(err).toContain("wingspan-turn.de.ruletree");
  });

  test("passes Game Buddy's own tree-file support and editor strings", () => {
    const dir = folder();
    writeFileSync(
      join(dir, "app.js"),
      'const TREE_FILE = /\\.ruletree(\\.md)?$/i;\nconst accept = ".gamebuddy,.ruletree,.ruletree.md";\nconst label = "editor.title";\n',
    );
    const result = run(dir);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString()).toContain("OK: scanned 1 file(s)");
  });

  test("fails when bundled tree text leaks", () => {
    const dir = folder();
    writeFileSync(join(dir, "app.js"), 'export const tree = "---\\ntitle: Catan\\nslug: catan-turn\\n---";\n');
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toContain("tree text front matter");
  });

  test("fails an empty build folder", () => {
    const dir = folder();
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toContain("no files found");
  });

  test("fails when a library message chunk leaks", () => {
    const dir = folder();
    writeFileSync(join(dir, "app.js"), readFileSync(EN_MESSAGES, "utf8"));
    const result = run(dir);
    expect(result.exitCode).toBe(1);
    const err = result.stderr.toString();
    expect(err).toContain("diagnostic code");
    expect(err).toContain("library message key");
  });

  test("fails when the folder is missing", () => {
    const dir = join(tmpdir(), "pq-without-missing-folder");
    const result = run(dir);
    expect(result.exitCode).toBe(2);
    expect(result.stderr.toString()).toContain("Build folder not found");
  });
});
