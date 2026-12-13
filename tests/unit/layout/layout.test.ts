import { describe, expect, test } from "bun:test";
import { findOverlaps } from "../../../src/model/doc";
import { segmentHitsBox } from "../../../src/layout/geometry";
import type { Box } from "../../../src/model/doc";
import type { GraphDoc } from "../../../src/model/types";
import { parse } from "../../../src/parser";
import { layout } from "../../../src/layout";
import type { LayoutResult, Measure } from "../../../src/layout/contract";
import { fixture } from "../helpers";

const measure: Measure = (text, style) =>
  text.length * style.fontSize * (style.fontWeight >= 600 ? 0.62 : 0.56);

const AUTO_FIXTURES = [
  "trees/simple-turn.gametree",
  "trees/branch-loop.gametree",
  "headings/headings-turn.gametree.md",
  "headings/headings-merge.gametree.md",
  "trees/second-root.gametree",
  "trees/tabs-mixed.gametree",
  "trees/attrs.gametree",
  "trees/media.gametree",
  "styles/edge-styles.gametree",
  "headings/deep-headings.gametree.md",
  "trees/wide.gametree",
  "trees/grouped.gametree",
] as const;

function docOf(name: string): GraphDoc {
  return parse(fixture(name), { filename: name }).doc;
}

function run(name: string, options: Record<string, unknown> = {}): LayoutResult {
  return layout(docOf(name), { measure, ...options });
}

function plainBoxes(result: LayoutResult): Map<string, Box> {
  const boxes = new Map<string, Box>();
  for (const [id, box] of result.boxes) {
    boxes.set(id, { x: box.x, y: box.y, w: box.w, h: box.h });
  }
  return boxes;
}

function snapshot(result: LayoutResult) {
  return {
    boxes: [...result.boxes]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([id, box]) => [id, box.x, box.y, box.w, box.h]),
    routes: result.routes.map((route) => ({
      id: route.id,
      points: route.points,
      back: route.back,
      label: route.label,
      style: route.style,
      stub: route.stub,
      stubText: route.stubText,
    })),
    groups: result.groups,
    bounds: result.bounds,
  };
}

function onBoundary(point: { x: number; y: number }, box: Box): boolean {
  const eps = 1.01;
  const insideX = point.x >= box.x - eps && point.x <= box.x + box.w + eps;
  const insideY = point.y >= box.y - eps && point.y <= box.y + box.h + eps;
  const edge =
    Math.abs(point.x - box.x) <= eps ||
    Math.abs(point.x - (box.x + box.w)) <= eps ||
    Math.abs(point.y - box.y) <= eps ||
    Math.abs(point.y - (box.y + box.h)) <= eps;
  return insideX && insideY && edge;
}

function insideBounds(point: { x: number; y: number }, bounds: Box): boolean {
  return (
    point.x >= bounds.x - 0.01 &&
    point.x <= bounds.x + bounds.w + 0.01 &&
    point.y >= bounds.y - 0.01 &&
    point.y <= bounds.y + bounds.h + 0.01
  );
}

describe("layered layout", () => {
  test("no two node boxes overlap, in every direction", () => {
    for (const direction of ["down", "right", "up", "left"] as const) {
      for (const name of AUTO_FIXTURES) {
        const result = run(name, { direction });
        const overlaps = findOverlaps(plainBoxes(result));
        expect({ name, direction, overlaps }).toEqual({ name, direction, overlaps: [] });
      }
    }
  });

  test("box sizes follow the metrics and fit their lines", () => {
    for (const name of AUTO_FIXTURES) {
      const doc = docOf(name);
      const result = lineMetrics(doc);
      for (const node of doc.nodes) {
        const box = result.boxes.get(node.id);
        expect(box).toBeDefined();
        if (!box) continue;
        expect(box.w).toBeGreaterThanOrEqual(119.99);
        expect(box.w).toBeLessThanOrEqual(240.01);
        const textHeight = box.lines.length * 15 * 1.35;
        expect(box.h).toBeGreaterThanOrEqual(24 + textHeight - 0.01);
      }
    }
  });

  function lineMetrics(doc: GraphDoc): LayoutResult {
    return layout(doc, { measure });
  }

  test("no route segment runs through another node box", () => {
    for (const direction of ["down", "right", "up", "left"] as const) {
      for (const name of AUTO_FIXTURES) {
        const result = run(name, { direction });
        for (const route of result.routes) {
          for (let index = 1; index < route.points.length; index++) {
            for (const [id, box] of result.boxes) {
              if (id === route.from || id === route.to) continue;
              expect({
                name,
                direction,
                edge: route.id,
                box: id,
                hit: segmentHitsBox(route.points[index - 1], route.points[index], box),
              }).toEqual({ name, direction, edge: route.id, box: id, hit: false });
            }
          }
        }
      }
    }
  });

  test("every route starts and ends on a port of its node", () => {
    for (const name of AUTO_FIXTURES) {
      const doc = docOf(name);
      const result = layout(doc, { measure });
      for (const route of result.routes) {
        const from = result.boxes.get(route.from);
        const to = result.boxes.get(route.to);
        expect(from).toBeDefined();
        expect(to).toBeDefined();
        if (!from || !to) continue;
        expect(onBoundary(route.points[0], from)).toBe(true);
        // A stub ends at a tag, not at the far node. That is the point.
        if (route.stub) continue;
        expect(onBoundary(route.points[route.points.length - 1], to)).toBe(true);
      }
    }
  });

  test("bounds contain every box, route point and label centre", () => {
    for (const name of AUTO_FIXTURES) {
      const result = run(name);
      for (const box of result.boxes.values()) {
        expect(insideBounds({ x: box.x, y: box.y }, result.bounds)).toBe(true);
        expect(insideBounds({ x: box.x + box.w, y: box.y + box.h }, result.bounds)).toBe(true);
      }
      for (const route of result.routes) {
        for (const point of route.points) {
          expect(insideBounds(point, result.bounds)).toBe(true);
        }
        if (route.label) expect(insideBounds(route.label, result.bounds)).toBe(true);
      }
    }
  });

  test("two runs on the same input are deep-equal", () => {
    for (const name of ["trees/branch-loop.gametree", "trees/wide.gametree", "trees/attrs.gametree"]) {
      expect(snapshot(run(name))).toEqual(snapshot(run(name)));
    }
  });

  test("the four directions keep every node and change the port sides", () => {
    const doc = docOf("trees/simple-turn.gametree");
    const down = layout(doc, { measure, direction: "down" });
    const sourceId = doc.nodes[0].id;
    const expected = {
      down: "bottom",
      up: "top",
      right: "right",
      left: "left",
    } as const;
    for (const direction of ["down", "up", "right", "left"] as const) {
      const result = direction === "down" ? down : layout(doc, { measure, direction });
      expect(result.boxes.size).toBe(doc.nodes.length);
      const route = result.routes.find((candidate) => candidate.from === sourceId);
      expect(route).toBeDefined();
      if (!route) continue;
      const box = result.boxes.get(sourceId);
      if (!box) continue;
      const point = route.points[0];
      const side = expected[direction];
      if (side === "bottom") expect(point.y).toBeCloseTo(box.y + box.h, 1);
      if (side === "top") expect(point.y).toBeCloseTo(box.y, 1);
      if (side === "right") expect(point.x).toBeCloseTo(box.x + box.w, 1);
      if (side === "left") expect(point.x).toBeCloseTo(box.x, 1);
    }
  });

  test("an explicit fromPort and toPort are honoured", () => {
    const doc = docOf("trees/attrs.gametree");
    const edge = doc.edges.find((candidate) => candidate.label === "yes");
    expect(edge).toBeDefined();
    if (!edge) return;
    const result = layout(doc, { measure });
    const route = result.routes.find((candidate) => candidate.id === edge.id);
    const from = result.boxes.get(edge.from);
    const to = result.boxes.get(edge.to);
    expect(route).toBeDefined();
    expect(from).toBeDefined();
    expect(to).toBeDefined();
    if (!route || !from || !to) return;
    expect(route.points[0].y).toBeCloseTo(from.y + from.h, 1);
    expect(route.points[route.points.length - 1].y).toBeCloseTo(to.y, 1);
  });

  test("edge style changes the route style, not the waypoints", () => {
    const doc = docOf("trees/branch-loop.gametree");
    const curve = layout(doc, { measure, edgeStyle: "curve" });
    const orthogonal = layout(doc, { measure, edgeStyle: "orthogonal" });
    const straight = layout(doc, { measure, edgeStyle: "straight" });
    expect(orthogonal.routes.map((route) => route.points)).toEqual(
      curve.routes.map((route) => route.points),
    );
    expect(straight.routes.map((route) => route.points)).toEqual(
      curve.routes.map((route) => route.points),
    );
    expect(curve.routes.every((route) => route.style === "curve")).toBe(true);
    expect(orthogonal.routes.every((route) => route.style === "orthogonal")).toBe(true);
    expect(straight.routes.every((route) => route.style === "straight")).toBe(true);
  });
});

describe("cycles and components", () => {
  test("a cycle terminates and places every node", () => {
    const doc = docOf("trees/branch-loop.gametree");
    const result = layout(doc, { measure });
    expect(result.boxes.size).toBe(doc.nodes.length);
    const back = result.routes.find((route) => route.to === "turn" && route.from !== "turn");
    expect(back).toBeDefined();
    expect(back?.back).toBe(true);
  });

  test("a cycle-closing edge runs around the outside when loopbacks are full", () => {
    const result = run("trees/branch-loop.gametree", { loopbacks: "full" });
    const route = result.routes.find((candidate) => candidate.to === "turn" && candidate.from !== "turn");
    expect(route).toBeDefined();
    if (!route) return;
    let minLeft = Infinity;
    let minTop = Infinity;
    let maxRight = -Infinity;
    let maxBottom = -Infinity;
    for (const box of result.boxes.values()) {
      minLeft = Math.min(minLeft, box.x);
      minTop = Math.min(minTop, box.y);
      maxRight = Math.max(maxRight, box.x + box.w);
      maxBottom = Math.max(maxBottom, box.y + box.h);
    }
    // The safe lane may be on any side; it must leave the node bounding box.
    expect(
      route.points.some(
        (point) =>
          point.x > maxRight || point.x < minLeft || point.y > maxBottom || point.y < minTop,
      ),
    ).toBe(true);
  });

  test("return edges become a short tagged stub by default", () => {
    const result = run("trees/branch-loop.gametree");
    const route = result.routes.find((candidate) => candidate.to === "turn" && candidate.from !== "turn");
    expect(route?.back).toBe(true);
    expect(route?.stub).toBe(true);
    expect(route?.stubText).toContain("↩");
    const from = result.boxes.get(route?.from ?? "");
    expect(from).toBeDefined();
    if (!route || !from) return;
    const first = route.points[0];
    const last = route.points[route.points.length - 1];
    expect(Math.hypot(last.x - first.x, last.y - first.y)).toBeLessThan(100);
  });

  test("an explicit stub tag stays short and names its target", () => {
    const doc = parse(
      "---\nstart: a\n---\n\nA @a\n  B @b\n    C @c\n      --> @a {stub: true}\n",
    ).doc;
    const result = layout(doc, { measure });
    const back = result.routes.find((route) => route.to === "a" && route.from !== "a");
    expect(back?.stub).toBe(true);
    expect(back?.stubText).toContain("Start");
  });

  test("stub false keeps one full return path", () => {
    const doc = parse(
      "---\nstart: a\n---\n\nA @a\n  B @b\n    C @c\n      --> @a {stub: false}\n",
    ).doc;
    const result = layout(doc, { measure });
    const back = result.routes.find((route) => route.to === "a" && route.from !== "a");
    expect(back?.stub).toBeUndefined();
    expect(back?.points.length).toBeGreaterThan(2);
  });

  test("disconnected components are placed and separated", () => {
    const doc = docOf("trees/second-root.gametree");
    const result = layout(doc, { measure, componentGap: 80 });
    expect(result.boxes.size).toBe(4);
    const first = [result.boxes.get("first-root"), result.boxes.get("a-child")].filter(
      (box): box is NonNullable<typeof box> => !!box,
    );
    const second = [result.boxes.get("second-root"), result.boxes.get("another-child")].filter(
      (box): box is NonNullable<typeof box> => !!box,
    );
    const firstBottom = Math.max(...first.map((box) => box.y + box.h));
    const secondTop = Math.min(...second.map((box) => box.y));
    expect(secondTop - firstBottom).toBeGreaterThanOrEqual(79.5);
  });
});

describe("groups", () => {
  test("a group box contains its members and the group padding", () => {
    const doc = docOf("trees/grouped.gametree");
    const result = layout(doc, { measure, groupPadding: 16 });
    expect(result.groups).toBeDefined();
    const groups = result.groups ?? [];
    expect(groups.length).toBeGreaterThanOrEqual(2);
    for (const group of groups) {
      const label = group.label;
      const members = doc.nodes.filter((node) => node.group === label);
      expect(members.length).toBeGreaterThan(0);
      for (const node of members) {
        const box = result.boxes.get(node.id);
        if (!box) continue;
        expect(group.x).toBeLessThanOrEqual(box.x - 16 + 0.01);
        expect(group.y).toBeLessThanOrEqual(box.y - 16 + 0.01);
        expect(group.x + group.w).toBeGreaterThanOrEqual(box.x + box.w + 16 - 0.01);
        expect(group.y + group.h).toBeGreaterThanOrEqual(box.y + box.h + 16 - 0.01);
      }
    }
  });

  test("groups keep every rank and stay inside bounds", () => {
    const doc = docOf("trees/grouped.gametree");
    const withGroups = layout(doc, { measure });
    const plain: GraphDoc = {
      ...doc,
      nodes: doc.nodes.map((node) => {
        const copy = { ...node };
        delete copy.group;
        return copy;
      }),
    };
    const withoutGroups = layout(plain, { measure });
    for (const node of doc.nodes) {
      const a = withGroups.boxes.get(node.id);
      const b = withoutGroups.boxes.get(node.id);
      if (!a || !b) continue;
      // A group is a visual band: it may shift nodes sideways in their rank,
      // never to another rank.
      expect(a.y).toBeCloseTo(b.y, 1);
      expect(a.h).toBeCloseTo(b.h, 1);
    }
    expect(findOverlaps(withGroups.boxes).length).toBe(0);
    for (const group of withGroups.groups ?? []) {
      expect(insideBounds({ x: group.x, y: group.y }, withGroups.bounds)).toBe(true);
      expect(
        insideBounds({ x: group.x + group.w, y: group.y + group.h }, withGroups.bounds),
      ).toBe(true);
    }
  });

  test("overlapping group boxes are allowed", () => {
    const doc: GraphDoc = {
      meta: {},
      nodes: [
        { id: "a", text: "A", kind: "action", group: "One" },
        { id: "b", text: "B", kind: "action", group: "Two" },
      ],
      edges: [{ id: "a->b:0", from: "a", to: "b", role: "child" }],
    };
    const result = layout(doc, { measure, rankGap: 40 });
    const boxes = new Map<string, Box>();
    for (const group of result.groups ?? []) {
      boxes.set(group.id, { x: group.x, y: group.y, w: group.w, h: group.h });
    }
    expect((result.groups ?? []).length).toBe(2);
    expect(findOverlaps(boxes).length).toBeGreaterThan(0);
  });
});

describe("manual layout", () => {
  test("pinned centres are honoured within one pixel", () => {
    const doc = docOf("trees/freeform.gametree");
    const result = layout(doc, { measure, engine: "manual" });
    for (const node of doc.nodes) {
      if (!node.pos) continue;
      const box = result.boxes.get(node.id);
      expect(box).toBeDefined();
      if (!box) continue;
      expect(box.x + box.w / 2).toBeCloseTo(node.pos.x, 0);
      expect(box.y + box.h / 2).toBeCloseTo(node.pos.y, 0);
      expect(box.pinned).toBe(true);
    }
  });

  test("unpinned nodes fall back into a grid to the right", () => {
    const doc = docOf("trees/freeform.gametree");
    const result = layout(doc, { measure, engine: "manual" });
    let pinnedRight = -Infinity;
    for (const node of doc.nodes) {
      if (!node.pos) continue;
      const box = result.boxes.get(node.id);
      if (box) pinnedRight = Math.max(pinnedRight, box.x + box.w);
    }
    const four = result.boxes.get("four");
    expect(four).toBeDefined();
    if (four) expect(four.x).toBeGreaterThan(pinnedRight);
  });

  test("a deliberate overlap is reported", () => {
    const doc: GraphDoc = {
      meta: {},
      nodes: [
        { id: "a", text: "A", kind: "action", pos: { x: 100, y: 100 } },
        { id: "b", text: "B", kind: "action", pos: { x: 110, y: 110 } },
      ],
      edges: [],
    };
    const result = layout(doc, { measure, engine: "manual" });
    expect(findOverlaps(plainBoxes(result))).toEqual([{ a: "a", b: "b" }]);
  });
});

describe("metrics and engines", () => {
  test("changing maxNodeWidth, fontSize, rankGap or padding changes the result", () => {
    const doc = docOf("trees/simple-turn.gametree");
    const base = layout(doc, { measure });
    const narrow = layout(doc, { measure, maxNodeWidth: 150 });
    const big = layout(doc, { measure, fontSize: 20 });
    const spaced = layout(doc, { measure, rankGap: 120 });
    const padded = layout(doc, { measure, padding: 60 });
    expect(Math.max(...[...narrow.boxes.values()].map((box) => box.w))).toBeLessThanOrEqual(150);
    expect(big.bounds.h).toBeGreaterThan(base.bounds.h);
    expect(spaced.bounds.h).toBeGreaterThan(base.bounds.h);
    expect(padded.bounds.w).toBeGreaterThan(base.bounds.w);
    for (const result of [narrow, big, spaced, padded]) {
      expect(findOverlaps(plainBoxes(result))).toEqual([]);
    }
  });

  test("a custom engine result is returned verbatim", () => {
    const fixed: LayoutResult = {
      boxes: new Map(),
      routes: [],
      groups: [],
      bounds: { x: 0, y: 0, w: 10, h: 10 },
    };
    const engine = { id: "fixed", layout: () => fixed };
    expect(layout(docOf("trees/simple-turn.gametree"), { measure, engine })).toBe(fixed);
  });
});

describe("performance", () => {
  test("a 200-node chain and a 200-node wide tree lay out quickly", () => {
    const chainLines = ["Root"];
    for (let index = 1; index < 200; index++) chainLines.push(`${"  ".repeat(index)}Node ${index}`);
    const chain = parse(chainLines.join("\n")).doc;
    const wideLines = ["Root"];
    for (let index = 1; index < 200; index++) wideLines.push(`  Child ${index}`);
    const wide = parse(wideLines.join("\n")).doc;

    const started = performance.now();
    const chainResult = layout(chain, { measure });
    const middle = performance.now();
    const wideResult = layout(wide, { measure });
    const ended = performance.now();
    console.log(
      `layout: 200-chain ${(middle - started).toFixed(1)} ms, 200-wide ${(ended - middle).toFixed(1)} ms`,
    );

    expect(chainResult.boxes.size).toBe(200);
    expect(wideResult.boxes.size).toBe(200);
    expect(findOverlaps(plainBoxes(chainResult))).toEqual([]);
    expect(findOverlaps(plainBoxes(wideResult))).toEqual([]);
    expect(ended - started).toBeLessThan(3000);
  });
});
