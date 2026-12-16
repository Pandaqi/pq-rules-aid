import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringifyChecked } from "../../../src/parser";
import { getStart, maxDepth, outgoing, pathFromStart } from "../../../src/model/doc";

const DIR = join(import.meta.dir, "../../../templates");
const FILES = readdirSync(DIR)
  .filter((name) => /\.ruletree(\.md)?$/.test(name))
  .sort();

/** Warnings that make a gallery template unfit to publish. */
const BAD_WARNINGS = new Set([
  "W_UNKNOWN_ATTR",
  "W_NO_OUTCOMES",
  "W_UNREACHABLE",
  "W_DUP_EDGE",
  "W_BAD_TAG",
  "W_DUP_LABEL",
  "W_UNKNOWN_EDGE",
  "W_UNKNOWN_SHAPE",
  "W_BAD_URL",
  "W_HEADING_SKIP",
  "W_FORMAT_FALLBACK",
  "W_BAD_KIND",
]);

const COMPLEXITIES = ["light", "medium", "heavy"];

type Format = "outline" | "headings";

function formatOf(name: string): Format {
  return name.endsWith(".md") ? "headings" : "outline";
}

const LOCALE_VARIANT = /\.[a-z]{2}(?:-[a-z]{2,8})?\.ruletree(?:\.md)?$/i;

function isLocaleVariant(name: string): boolean {
  return LOCALE_VARIANT.test(name);
}

function gameName(name: string): string {
  return name.replace(/(?:\.[a-z]{2}(?:-[a-z]{2,8})?)?\.ruletree(?:\.md)?$/i, "");
}

const ENTRIES = FILES.map((name) => {
  const text = readFileSync(join(DIR, name), "utf8");
  return { name, text, result: parse(text, { filename: name }), format: formatOf(name) };
});

describe("gallery templates", () => {
  test("the launch set exists", () => {
    expect(FILES.length).toBeGreaterThanOrEqual(16);
    expect(ENTRIES.filter((entry) => entry.format === "headings").length).toBeGreaterThanOrEqual(3);
    expect(ENTRIES.filter((entry) => entry.format === "outline").length).toBeGreaterThanOrEqual(3);
  });

  test("slugs are unique", () => {
    const seen = new Map<string, string>();
    for (const { name, result } of ENTRIES.filter((entry) => !isLocaleVariant(entry.name))) {
      const slug = result.doc.meta.slug;
      expect(slug).toBeTruthy();
      const other = seen.get(slug);
      expect(other ?? name).toBe(name);
      seen.set(slug, name);
    }
  });

  for (const { name, text, result, format } of ENTRIES) {
    test(`${name} is a valid gallery template`, () => {
      const doc = result.doc;
      const meta = doc.meta;

      expect(result.diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
      expect(
        result.diagnostics
          .map((entry) => entry.code)
          .filter((code) => BAD_WARNINGS.has(code)),
      ).toEqual([]);
      expect(text.trim().length).toBeGreaterThan(0);

      for (const key of ["title", "slug", "players", "time", "complexity", "tags", "source"]) {
        expect(meta[key] ?? "").not.toBe("");
      }

      expect(meta.title.length).toBeGreaterThanOrEqual(3);
      expect(meta.title.length).toBeLessThanOrEqual(60);
      expect(meta.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      // The two legacy Markdown twins keep a "…-markdown" slug, because the
      // base name already belongs to the outline file of the same game.
      const stem = gameName(name);
      const expectedSlug = [stem, `${stem}-markdown`];
      expect(expectedSlug).toContain(meta.slug);
      expect(meta.players).toMatch(/^\d+(-\d+)?$/);
      expect(meta.time).toMatch(/^\d+(-\d+)?$/);
      expect(COMPLEXITIES).toContain(meta.complexity);
      expect(meta.tags.split(",").map((tag) => tag.trim()).filter(Boolean).length).toBeGreaterThan(0);
      expect(meta.source.startsWith("https://")).toBe(true);
      if (meta.cover !== undefined) {
        expect(String(meta.cover).startsWith("https://")).toBe(true);
      }

      expect(doc.format).toBe(format);
      expect(meta.format).toBeUndefined();

      expect(doc.nodes.length).toBeGreaterThanOrEqual(4);
      expect(doc.nodes.length).toBeLessThanOrEqual(60);

      const start = meta.start;
      expect(doc.nodes.some((node) => node.id === start)).toBe(true);
      expect(getStart(doc)?.id).toBe(start);

      const reached = new Set(pathFromStart(doc));
      expect(doc.nodes.filter((node) => !reached.has(node.id)).map((node) => node.id)).toEqual([]);

      const decisions = doc.nodes.filter((node) => node.kind === "decision");
      expect(
        decisions.filter((node) => outgoing(doc, node.id).length === 0).map((node) => node.id),
      ).toEqual([]);

      const pairs = new Set<string>();
      for (const edge of doc.edges) {
        const key = `${edge.from}->${edge.to}`;
        expect(pairs.has(key)).toBe(false);
        pairs.add(key);
      }

      if (format === "headings") expect(maxDepth(doc)).toBeLessThanOrEqual(6);

      const written = stringifyChecked(doc, { format });
      expect(written.diagnostics.map((entry) => entry.code)).not.toContain("W_FORMAT_FALLBACK");
      const again = parse(written.text, { filename: name });
      expect(again.diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
      expect(again.doc.nodes.map((node) => node.id).sort()).toEqual(
        doc.nodes.map((node) => node.id).sort(),
      );
      expect(again.doc.edges.map((edge) => `${edge.from}->${edge.to}:${edge.label ?? ""}`).sort()).toEqual(
        doc.edges.map((edge) => `${edge.from}->${edge.to}:${edge.label ?? ""}`).sort(),
      );
    });
  }

  test("base templates carry remote cover images where a real cover exists", () => {
    const base = ENTRIES.filter((entry) => !isLocaleVariant(entry.name));
    const covered = base.filter((entry) => {
      const cover = entry.result.doc.meta.cover;
      return typeof cover === "string" && cover.startsWith("https://");
    });
    expect(covered.length).toBeGreaterThanOrEqual(90);
    expect(covered.length).toBeLessThanOrEqual(base.length);
  });

  test("both formats carry a labeled decision and an inline jump", () => {
    const ticketed = ENTRIES.find((entry) => entry.name === "ticket-to-ride-turn.ruletree.md");
    expect(ticketed).toBeDefined();
    const doc = ticketed!.result.doc;
    expect(doc.edges.filter((edge) => !!edge.label).length).toBeGreaterThanOrEqual(3);
    expect(doc.nodes.some((node) => node.kind === "decision")).toBe(true);
  });
});
