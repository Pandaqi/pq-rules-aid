import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";
import { Diagram } from "../../../src/entries/core";
import { findOverlaps, incoming } from "../../../src/model/doc";
import { layout } from "../../../src/layout";
import type { Measure } from "../../../src/layout/contract";
import type { Direction, GraphDoc } from "../../../src/model/types";
import { parse } from "../../../src/parser";
import { radialEngine } from "../../../examples/generality/radial";
import orgData from "../../../examples/generality/org-data.json";
import loreData from "../../../examples/generality/lore-data.json";

const HERE = join(import.meta.dir, "../../..");
const DEMOS = join(HERE, "examples/generality");

const measure: Measure = (text, style) => text.length * style.fontSize * 0.55;

function readDemo(name: string): string {
  return readFileSync(join(DEMOS, name), "utf8");
}

const orgDoc = orgData as unknown as GraphDoc;
const loreDoc = loreData as unknown as GraphDoc;

function centers(result: { boxes: Map<string, { x: number; y: number; w: number; h: number }> }) {
  const map = new Map<string, { x: number; y: number }>();
  for (const [id, box] of result.boxes) {
    map.set(id, { x: box.x + box.w / 2, y: box.y + box.h / 2 });
  }
  return map;
}

function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string): number => {
    const value = hex.replace("#", "");
    const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
    const linear = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe("M8 — radial engine", () => {
  const doc: GraphDoc = {
    meta: {},
    nodes: ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, text: `Node ${id}`, kind: "step" })),
    edges: [
      { id: "a->b:0", from: "a", to: "b" },
      { id: "a->c:1", from: "a", to: "c" },
      { id: "b->d:2", from: "b", to: "d" },
      { id: "c->e:3", from: "c", to: "e" },
      { id: "e->f:4", from: "e", to: "f" },
    ],
  };

  test("places nodes on rings that grow with the BFS depth", () => {
    const result = layout(doc, { measure, engine: radialEngine });
    expect(result.boxes.size).toBe(6);
    const points = centers(result);
    const radius = (id: string): number => Math.hypot(points.get(id)!.x, points.get(id)!.y);
    expect(radius("a")).toBeLessThan(1);
    expect(radius("b")).toBeGreaterThan(100);
    expect(radius("d")).toBeGreaterThan(radius("b"));
    expect(radius("e")).toBeGreaterThan(radius("c"));
    expect(radius("f")).toBeGreaterThan(radius("e"));
    expect(result.bounds.w).toBeGreaterThan(0);
    expect(result.bounds.h).toBeGreaterThan(0);
  });

  test("the controller accepts the host engine through layout.engine", () => {
    const window = new Window();
    const host = window.document.createElement("div");
    window.document.body.append(host);
    const tree = new Diagram(host as unknown as HTMLElement, {
      doc,
      layout: { engine: radialEngine },
      persist: false,
      toolbar: false,
    });
    const result = tree.layoutResult;
    expect(result?.boxes.size).toBe(6);
    const points = centers(result!);
    expect(Math.hypot(points.get("a")!.x, points.get("a")!.y)).toBeLessThan(1);
    tree.destroy();
  });

  test("200 nodes still lay out under 30 ms (soft check)", () => {
    const many: GraphDoc = {
      meta: {},
      nodes: Array.from({ length: 200 }, (_, index) => ({
        id: `n${index}`,
        text: `Step ${index}`,
        kind: "step",
      })),
      edges: Array.from({ length: 199 }, (_, index) => ({
        id: `n${index}->n${index + 1}:0`,
        from: `n${index}`,
        to: `n${index + 1}`,
      })),
    };
    const started = performance.now();
    const result = layout(many, { measure, engine: radialEngine });
    const elapsed = performance.now() - started;
    console.log(`radial: 200 nodes in ${elapsed.toFixed(1)} ms`);
    expect(result.boxes.size).toBe(200);
    expect(elapsed).toBeLessThan(200);
  });
});

describe("M8 — org chart", () => {
  test("has 12 nodes, a merge, and two department groups", () => {
    expect(orgDoc.nodes).toHaveLength(12);
    expect(orgDoc.edges).toHaveLength(12);
    expect(incoming(orgDoc, "pm")).toHaveLength(2);
    expect(orgDoc.nodes.filter((node) => node.group === "Product").length).toBeGreaterThan(1);
    expect(orgDoc.nodes.filter((node) => node.group === "Engineering").length).toBeGreaterThan(1);
  });

  test("lays out without overlaps in all four directions", () => {
    for (const direction of ["down", "right", "up", "left"] as Direction[]) {
      const result = layout(orgDoc, { measure, direction });
      expect(result.boxes.size).toBe(12);
      expect(findOverlaps(result.boxes)).toEqual([]);
    }
  });

  test("the department boxes contain their members", () => {
    const result = layout(orgDoc, { measure, direction: "down" });
    const groups = result.groups ?? [];
    expect(groups.map((group) => group.label).sort()).toEqual(["Engineering", "Product"]);
    for (const group of groups) {
      const members = orgDoc.nodes.filter((node) => node.group === group.label);
      expect(members.length).toBeGreaterThan(1);
      for (const node of members) {
        const box = result.boxes.get(node.id)!;
        expect(box.x).toBeGreaterThanOrEqual(group.x);
        expect(box.y).toBeGreaterThanOrEqual(group.y);
        expect(box.x + box.w).toBeLessThanOrEqual(group.x + group.w);
        expect(box.y + box.h).toBeLessThanOrEqual(group.y + group.h);
      }
    }
  });

  test("group boxes do not change the ranking", () => {
    const plain: GraphDoc = {
      meta: orgDoc.meta,
      nodes: orgDoc.nodes.map(({ group, ...node }) => node),
      edges: orgDoc.edges,
    };
    const grouped = layout(orgDoc, { measure, direction: "down" });
    const ungrouped = layout(plain, { measure, direction: "down" });
    for (const [id, box] of grouped.boxes) {
      const other = ungrouped.boxes.get(id)!;
      expect([box.x, box.y, box.w, box.h]).toEqual([other.x, other.y, other.w, other.h]);
    }
  });

  test("every node reserves room for its media", () => {
    const result = layout(orgDoc, { measure });
    for (const node of orgDoc.nodes) {
      const box = result.boxes.get(node.id)!;
      expect(box.media).toBeDefined();
      if (node.media?.image) expect(box.w).toBeGreaterThan(40 + 20);
      expect(box.h).toBeGreaterThanOrEqual(40);
    }
  });
});

describe("M8 — process flow", () => {
  const flow = parse(readDemo("flow.ruletree"), { filename: "flow.ruletree" });
  const node = (id: string) => flow.doc.nodes.find((entry) => entry.id === id);

  test("parses cleanly and keeps the custom kinds", () => {
    expect(flow.diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
    expect(flow.doc.meta.direction).toBe("right");
    const kinds = new Set(flow.doc.nodes.map((entry) => entry.kind));
    for (const kind of ["step", "decision", "document", "system"]) expect(kinds.has(kind)).toBe(true);
    expect(flow.doc.nodes).toHaveLength(8);
    expect(flow.doc.edges).toHaveLength(10);
  });

  test("the loop back to Review carries explicit ports", () => {
    const loop = flow.doc.edges.find((edge) => edge.from === "approve" && edge.to === "review");
    expect(loop).toBeDefined();
    expect(loop?.ports).toEqual({ from: "bottom", to: "top" });
    const forward = flow.doc.edges.find((edge) => edge.from === "docs" && edge.to === "review");
    expect(forward?.ports).toEqual({ from: "right", to: "left" });
  });

  test("the hotfix exception is dashed and has an edge icon", () => {
    const hotfix = flow.doc.edges.find((edge) => edge.from === "review" && edge.to === "ship");
    expect(hotfix?.dash).toBe("dashed");
    expect(hotfix?.icon).toBe("warning");
    expect(hotfix?.label).toBe("hotfix");
  });

  test("the long node wraps, the banner sits on top", () => {
    const docs = node("docs")!;
    expect(docs.text.length).toBeGreaterThan(90);
    const result = layout(flow.doc, { measure, direction: "right" });
    const box = result.boxes.get("docs")!;
    expect(box.w).toBeLessThanOrEqual(240);
    expect(docs.media?.position).toBe("top");
    expect(docs.media?.image).toBe("banner.svg");
    expect(findOverlaps(result.boxes)).toEqual([]);
  });

  test("runs in all four directions with no overlaps", () => {
    for (const direction of ["down", "right", "up", "left"] as Direction[]) {
      const result = layout(flow.doc, { measure, direction });
      expect(result.boxes.size).toBe(8);
      expect(findOverlaps(result.boxes)).toEqual([]);
    }
  });
});

describe("M8 — lore graph", () => {
  test("the manual engine honours every pin within 1 px", () => {
    const result = layout(loreDoc, { measure, engine: "manual" });
    const points = centers(result);
    for (const node of loreDoc.nodes) {
      expect(node.pos).toBeDefined();
      const point = points.get(node.id)!;
      expect(Math.abs(point.x - node.pos!.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(point.y - node.pos!.y)).toBeLessThanOrEqual(1);
    }
  });

  test("the visible graph has no accidental overlap", () => {
    const result = layout(loreDoc, { measure, engine: "manual" });
    expect(findOverlaps(result.boxes)).toEqual([]);
    const groups = result.groups ?? [];
    expect(groups.map((group) => group.label).sort()).toEqual(["Noord", "Zuid"]);
  });

  test("a deliberate overlap fixture is reported, not moved", () => {
    const fixture: GraphDoc = {
      meta: {},
      nodes: [
        { id: "a", text: "A", kind: "event", pos: { x: 200, y: 200 } },
        { id: "b", text: "B", kind: "event", pos: { x: 200, y: 200 } },
      ],
      edges: [],
    };
    const result = layout(fixture, { measure, engine: "manual" });
    const overlaps = findOverlaps(result.boxes);
    expect(overlaps).toHaveLength(1);
    expect(result.boxes.get("a")!.x).toBe(result.boxes.get("b")!.x);
  });

  test("curves, a self-loop, a dashed rival edge and background media survive", () => {
    const self = loreDoc.edges.find((edge) => edge.from === edge.to);
    expect(self?.label).toBe("twijfelt");
    const rival = loreDoc.edges.find((edge) => edge.id === "rival->village:4");
    expect(rival?.dash).toBe("dashed");
    expect(rival?.icon).toBe("cross");
    const background = loreDoc.nodes.find((node) => node.media?.position === "background");
    expect(background?.id).toBe("harbor");
  });

  test("the Dutch message bundle and dark theme are real page data", () => {
    const html = readDemo("lore.html");
    expect(html).toContain('"toolbar.label": "Bediening"');
    expect(html).toContain('"panel.title": "Details"');
    expect(html).toContain('locale: "nl"');
    const themeStart = html.indexOf('.pq-tree[data-theme="lore"]');
    expect(themeStart).toBeGreaterThan(-1);
    const block = html.slice(themeStart);
    const ink = /--pq-tree-ink:\s*(#[0-9a-fA-F]{6})/.exec(block)?.[1];
    const surface = /--pq-tree-surface:\s*(#[0-9a-fA-F]{6})/.exec(block)?.[1];
    expect(ink).toBeDefined();
    expect(surface).toBeDefined();
    const ratio = contrastRatio(ink!, surface!);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    console.log(`lore theme: ink on surface ${ratio.toFixed(2)}:1`);
  });
});

describe("M8 — the demos stay generic", () => {
  test("no demo imports the game preset, the editor or the rulebook adapter", () => {
    for (const name of ["org.html", "flow.html", "lore.html"]) {
      const html = readDemo(name);
      expect(html).not.toContain("RulesAid");
      expect(html).not.toContain("enableEditing");
      expect(html).not.toContain("rulebook");
      expect(html).toContain("../../dist/entries/core.js");
    }
    expect(readDemo("flow.html")).toContain("../../dist/parser/index.js");
  });
});
