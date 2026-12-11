import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "../../src/parser";
import { layout } from "../../src/layout";
import type { LayoutResult, Measure } from "../../src/layout/contract";
import type { Point } from "../../src/layout/geometry";

/**
 * Line-quality guard: count exact overlaps (a shared segment longer than 6 px)
 * and crossings between two edges that do not share a node. A fan into one
 * step or a loop out of one step is meant to meet, so it does not count.
 */

const measure: Measure = (text, style) =>
  text.length * style.fontSize * (style.fontWeight >= 600 ? 0.62 : 0.56);

interface Seg {
  axis: "h" | "v";
  k: number;
  lo: number;
  hi: number;
}

function segments(points: Point[]): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (Math.abs(a.y - b.y) < 0.01 && Math.abs(a.x - b.x) > 0.01) {
      out.push({ axis: "h", k: a.y, lo: Math.min(a.x, b.x), hi: Math.max(a.x, b.x) });
    } else if (Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) > 0.01) {
      out.push({ axis: "v", k: a.x, lo: Math.min(a.y, b.y), hi: Math.max(a.y, b.y) });
    }
  }
  return out;
}

function stats(result: LayoutResult) {
  let overlaps = 0;
  let crossings = 0;
  for (let i = 0; i < result.routes.length; i++) {
    for (let j = i + 1; j < result.routes.length; j++) {
      const a = result.routes[i];
      const b = result.routes[j];
      if (a.from === b.from || a.to === b.to || a.from === b.to || a.to === b.from) continue;
      let overlap = 0;
      let crossing = 0;
      for (const s of segments(a.points)) {
        for (const t of segments(b.points)) {
          if (s.axis === t.axis) {
            if (Math.abs(s.k - t.k) < 0.6) {
              overlap += Math.max(0, Math.min(s.hi, t.hi) - Math.max(s.lo, t.lo));
            }
            continue;
          }
          const h = s.axis === "h" ? s : t;
          const v = s.axis === "v" ? s : t;
          if (v.k > h.lo + 0.5 && v.k < h.hi - 0.5 && h.k > v.lo + 0.5 && h.k < v.hi - 0.5) {
            crossing++;
          }
        }
      }
      if (overlap > 6) overlaps++;
      if (crossing > 0) crossings++;
    }
  }
  return { overlaps, crossings };
}

function run(file: string, strictSeparation: boolean) {
  const text = readFileSync(join(import.meta.dir, "../../templates", file), "utf8");
  const doc = parse(text, { filename: file }).doc;
  return stats(layout(doc, { measure, strictSeparation }));
}

describe("line quality on the gallery trees", () => {
  test("Catan keeps its crossings and shared segments in check", () => {
    const normal = run("catan-turn.gametree", false);
    const strict = run("catan-turn.gametree", true);
    expect(normal.crossings).toBeLessThanOrEqual(5);
    expect(normal.overlaps).toBeLessThanOrEqual(4);
    // Strict mode removes every shared segment between unrelated lines. It can
    // add one extra turn, so its crossing limit is one above the default.
    expect(strict.overlaps).toBe(0);
    expect(strict.crossings).toBeLessThanOrEqual(6);
  });

  test("Pandemic keeps its crossings and shared segments in check", () => {
    const normal = run("pandemic-turn.gametree.md", false);
    const strict = run("pandemic-turn.gametree.md", true);
    expect(normal.crossings).toBeLessThanOrEqual(6);
    expect(normal.overlaps).toBe(0);
    expect(strict.crossings).toBeLessThanOrEqual(6);
    expect(strict.overlaps).toBe(0);
  });

  test("strict mode is off by default", () => {
    const text = readFileSync(join(import.meta.dir, "../../templates/catan-turn.gametree"), "utf8");
    const doc = parse(text, { filename: "catan-turn.gametree" }).doc;
    const result = layout(doc, { measure });
    const normal = run("catan-turn.gametree", false);
    expect(stats(result)).toEqual(normal);
  });
});
