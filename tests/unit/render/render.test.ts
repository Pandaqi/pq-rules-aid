import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Window as HappyWindow } from "happy-dom";
import type { GraphDoc, GraphNode } from "../../../src/model/types";
import { emptyDoc } from "../../../src/model/types";
import { parse } from "../../../src/parser";
import { layout } from "../../../src/layout";
import type { LayoutOptions, Measure } from "../../../src/layout/contract";
import {
  exportSvgString,
  nameFor,
  printTree,
  render,
} from "../../../src/render";
import { arrowPath } from "../../../src/render/paths";
import { en } from "../../../src/i18n/messages/en";
import { cssFile, fixture } from "../helpers";

const measure: Measure = (text, style) =>
  text.length * style.fontSize * (style.fontWeight >= 600 ? 0.62 : 0.56);

const shapeFor = (node: GraphNode) =>
  node.shape ?? (node.kind === "decision" ? "chamfer" : node.kind === "end" ? "pill" : "rounded");

function make(
  doc: GraphDoc,
  layoutOptions: Partial<LayoutOptions> = {},
  renderOptions: Record<string, unknown> = {},
) {
  const window = new HappyWindow();
  const result = layout(doc, { measure, shapeFor, ...layoutOptions });
  const svg = render(doc, result, {
    document: window.document as unknown as Document,
    textStyle: { fontFamily: "mono", fontSize: 15, fontWeight: 500, lineHeight: 1.35, padX: 14, padY: 12 },
    ...renderOptions,
  });
  return { window, doc, result, svg };
}

function docOf(name: string): GraphDoc {
  return parse(fixture(name), { filename: name }).doc;
}

describe("nodes and edges", () => {
  test("node count, edge count, ids and classes", () => {
    const { doc, svg } = make(docOf("trees/branch-loop.ruletree"), {}, { title: "Taking a Turn" });
    expect(svg.querySelectorAll(".pq-node")).toHaveLength(doc.nodes.length);
    expect(svg.querySelectorAll(".pq-edge")).toHaveLength(doc.edges.length);
    expect(svg.querySelector('.pq-node[data-node-id="turn"]')).not.toBeNull();
    expect(svg.querySelector('.pq-edge[data-edge-from="turn"]')).not.toBeNull();
    expect(svg.querySelector("title")?.textContent).toBe("Taking a Turn");
  });

  test("start marker, decision shape and end class", () => {
    const { svg } = make(docOf("trees/branch-loop.ruletree"));
    const start = svg.querySelector('.pq-node[data-node-id="turn"]');
    expect(start?.classList.contains("is-start")).toBe(true);
    expect(start?.querySelector(".pq-start-dot")).not.toBeNull();
    const decision = svg.querySelector('.pq-node[data-node-id="seven"]');
    expect(decision?.classList.contains("pq-node--decision")).toBe(true);
    expect(decision?.getAttribute("data-shape")).toBe("chamfer");
    const end = svg.querySelector('.pq-node[data-node-id="trade"]');
    expect(end?.classList.contains("is-end")).toBe(true);
  });

  test("a custom kind gets pq-node--custom, not a made-up class", () => {
    const doc = emptyDoc();
    doc.nodes.push({ id: "step", text: "A step", kind: "step" });
    const { svg } = make(doc, {}, { kinds: ["action", "decision", "end"] });
    const node = svg.querySelector('.pq-node[data-node-id="step"]');
    expect(node?.classList.contains("pq-node--custom")).toBe(true);
    expect(node?.classList.contains("pq-node--step")).toBe(false);
    expect(node?.getAttribute("data-kind")).toBe("step");
  });

  test("a shapes override returns the path data", () => {
    const doc = emptyDoc();
    doc.nodes.push({ id: "a", text: "A", kind: "action" });
    const { svg } = make(doc, {}, { shapes: { rounded: (box: { w: number; h: number }) => `M 0 0 H ${box.w} V ${box.h} Z` } });
    const shape = svg.querySelector(".pq-node-shape");
    expect(shape?.getAttribute("d")).toContain("M 0 0");
  });

  test("every text line is centered in its node box", () => {
    const { result, svg } = make(docOf("trees/simple-turn.ruletree"));
    for (const group of svg.querySelectorAll(".pq-node")) {
      const id = group.getAttribute("data-node-id") ?? "";
      const box = result.boxes.get(id);
      const text = group.querySelector(".pq-node-text");
      expect(box).toBeDefined();
      expect(text?.getAttribute("text-anchor")).toBe("middle");
      for (const line of text?.querySelectorAll("tspan") ?? []) {
        expect(Number(line.getAttribute("x"))).toBeCloseTo((box?.w ?? 0) / 2, 5);
      }
    }
  });

  test("script text stays literal text", () => {
    const doc = emptyDoc();
    doc.nodes.push({ id: "a", text: "<script>alert(1)</script>", kind: "action" });
    const { svg } = make(doc);
    expect(svg.querySelector("script")).toBeNull();
    expect(svg.querySelector(".pq-node-text")?.textContent).toContain("<script>alert(1)</script>");
  });
});

describe("media", () => {
  test("an informative image has a label, a decorative image is hidden", () => {
    const doc = emptyDoc();
    doc.nodes.push(
      {
        id: "a",
        text: "Photo",
        kind: "action",
        media: { position: "left", image: "./photo.png", alt: "A photo" },
      },
      {
        id: "b",
        text: "Icon",
        kind: "action",
        media: { position: "left", icon: "start", alt: "" },
      },
    );
    const { svg } = make(doc);
    const image = svg.querySelector('.pq-node[data-node-id="a"] image');
    expect(image?.getAttribute("role")).toBe("img");
    expect(image?.getAttribute("aria-label")).toBe("A photo");
    const icon = svg.querySelector('.pq-node[data-node-id="b"] .pq-node-icon');
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
  });

  test("left media stays inside its node on every node", () => {
    const doc = docOf("trees/media.ruletree");
    const { svg, result } = make(doc);
    const leftNodes = doc.nodes.filter((node) => node.media?.position === "left");
    expect(leftNodes.length).toBeGreaterThan(0);
    for (const node of leftNodes) {
      const frame = svg.querySelector(
        `.pq-node[data-node-id="${node.id}"] .pq-node-media-bg`,
      );
      const box = result.boxes.get(node.id);
      expect(frame).not.toBeNull();
      expect(box).toBeDefined();
      const x = Number(frame?.getAttribute("x"));
      const y = Number(frame?.getAttribute("y"));
      const w = Number(frame?.getAttribute("width"));
      const h = Number(frame?.getAttribute("height"));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(box!.w + 0.01);
      expect(y + h).toBeLessThanOrEqual(box!.h + 0.01);
    }
  });

  test("a bad image URL never reaches the DOM", () => {
    const doc = emptyDoc();
    doc.nodes.push({
      id: "a",
      text: "Bad",
      kind: "action",
      media: { position: "left", image: "javascript:alert(1)" },
    });
    const { svg } = make(doc);
    expect(svg.querySelector("image")).toBeNull();
  });
});

describe("edges", () => {
  test("style, dash and arrow classes follow the edge", () => {
    const doc = emptyDoc();
    doc.nodes.push(
      { id: "a", text: "A", kind: "action" },
      { id: "b", text: "B", kind: "action" },
      { id: "c", text: "C", kind: "action" },
      { id: "d", text: "D", kind: "action" },
    );
    doc.edges.push(
      { id: "a->b:0", from: "a", to: "b", style: "curve", dash: "solid", arrow: "end" },
      { id: "b->c:0", from: "b", to: "c", style: "orthogonal", dash: "dashed", arrow: "both" },
      { id: "c->d:0", from: "c", to: "d", style: "straight", dash: "dotted", arrow: "none" },
    );
    const { svg } = make(doc);
    const edges = [...svg.querySelectorAll(".pq-edge")];
    expect(edges.map((edge) => edge.getAttribute("data-style"))).toEqual([
      "curve",
      "orthogonal",
      "straight",
    ]);
    expect(edges.map((edge) => edge.getAttribute("data-dash"))).toEqual([
      "solid",
      "dashed",
      "dotted",
    ]);
    expect(edges.map((edge) => edge.getAttribute("data-arrow"))).toEqual([
      "end",
      "both",
      "none",
    ]);
    expect(svg.querySelectorAll(".pq-edge-arrow")).toHaveLength(3);
    expect(svg.querySelectorAll("marker")).toHaveLength(0);
  });

  test("an orthogonal arrow follows the final elbow, not the raw diagonal", () => {
    const d = arrowPath([{ x: 0, y: 0 }, { x: 100, y: 100 }], true, 9, "orthogonal");
    const numbers = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    expect(numbers.slice(0, 4)).toEqual([100, 100, 91, 104.05]);
  });

  test("a two-point curve arrow follows the curve's vertical arrival", () => {
    const d = arrowPath([{ x: 0, y: 0 }, { x: 100, y: 100 }], true, 9, "curve");
    const numbers = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    expect(numbers.slice(0, 4)).toEqual([100, 100, 95.95, 91]);
  });

  test("an edge label pill draws before the label text", () => {
    const doc = emptyDoc();
    doc.nodes.push(
      { id: "a", text: "A", kind: "action" },
      { id: "b", text: "B", kind: "action" },
    );
    doc.edges.push({ id: "a->b:0", from: "a", to: "b", label: "go", icon: "info" });
    const { svg } = make(doc);
    const label = svg.querySelector(".pq-edge-label");
    expect(label?.querySelector(".pq-edge-label-text")?.textContent).toBe("go");
    expect(label?.querySelector(".pq-edge-icon")).not.toBeNull();
    const icon = label?.querySelector(".pq-edge-icon");
    const text = label?.querySelector(".pq-edge-label-text");
    if (icon && text) {
      expect(
        [...(label?.children ?? [])].indexOf(icon) < [...(label?.children ?? [])].indexOf(text),
      ).toBe(true);
    }
  });
});

describe("groups and themes", () => {
  test("groups draw behind edges, with a label and no tab stop", () => {
    const { svg } = make(docOf("trees/grouped.ruletree"));
    const groups = svg.querySelector(".pq-groups");
    expect(groups).not.toBeNull();
    const layers = [...svg.children].map((child) => child.getAttribute("class"));
    expect(layers.indexOf("pq-groups")).toBeLessThan(layers.indexOf("pq-edges"));
    expect(layers.indexOf("pq-edges")).toBeLessThan(layers.indexOf("pq-nodes"));
    expect(svg.querySelector(".pq-group-label")?.textContent).toBe("Setup");
    const group = svg.querySelector(".pq-group");
    expect(group?.getAttribute("tabindex")).toBeNull();
    expect(group?.getAttribute("role")).toBeNull();
  });

  test("the theme blocks map the tokens", () => {
    const css = cssFile("src/theme/style.css");
    expect(css).toContain('.pq-tree[data-theme="pandaqi"]');
    expect(css).toContain("--pq-tree-accent: var(--pq-primary");
    expect(css).toContain('.pq-tree[data-theme="neutral"]');
    expect(css).toContain("--pq-tree-accent: var(--accent, Highlight)");
  });

  test("no hard-coded hex outside the theme and print blocks", () => {
    const css = cssFile("src/theme/style.css");
    const stripped = css
      .replace(/\.pq-tree\[data-theme="[^"]+"\]\s*\{[\s\S]*?\n\}/g, "")
      .replace(/@media print\s*\{[\s\S]*\n\}\s*$/, "");
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe("export and print", () => {
  test("SVG export adds xmlns and a background, without a style block", () => {
    const { svg } = make(docOf("trees/simple-turn.ruletree"));
    const exported = exportSvgString(svg);
    expect(exported).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(exported).toContain("pq-export-bg");
    expect(exported).not.toContain("<style");
    expect(exported).toContain('fill="#ffffff"');
  });

  test("file names come from the title slug", () => {
    expect(nameFor("Taking a Turn")).toBe("taking-a-turn");
    expect(nameFor("Café & Crème!")).toBe("cafe-creme");
    expect(nameFor("")).toBe("rules-aid");
  });

  test("printTree sets a print pass and cleans up afterprint", () => {
    const { window, svg } = make(docOf("trees/simple-turn.ruletree"));
    const host = window.document.createElement("div") as unknown as HTMLElement;
    host.append(svg);
    let printed = 0;
    (window as unknown as { print: () => void }).print = () => {
      printed++;
    };
    const scale = printTree(host as unknown as HTMLElement, svg, "down", {
      window: window as unknown as Window,
    });
    expect(scale).toBeLessThanOrEqual(1);
    expect(printed).toBe(1);
    expect(host.classList.contains("pq-printing")).toBe(true);
    expect(window.document.getElementById("pq-print-page")?.textContent).toContain("A4 portrait");
    window.dispatchEvent(new window.Event("afterprint"));
    expect(host.classList.contains("pq-printing")).toBe(false);
    expect(window.document.getElementById("pq-print-page")).toBeNull();
  });

  test("a very large tree shows the print hint", () => {
    const { window, svg } = make(docOf("trees/wide.ruletree"));
    const host = window.document.createElement("div") as unknown as HTMLElement;
    host.append(svg);
    let printed = 0;
    (window as unknown as { print: () => void }).print = () => {
      printed++;
    };
    printTree(host as unknown as HTMLElement, svg, "down", {
      window: window as unknown as Window,
      messages: en,
    });
    expect(printed).toBe(1);
    expect(host.querySelector(".pq-print-hint")?.textContent).toContain("Large tree");
    window.dispatchEvent(new window.Event("afterprint"));
    expect(host.querySelector(".pq-print-hint")).toBeNull();
  });

  test("a 200-node render completes", () => {
    const lines = ["Root"];
    for (let index = 1; index < 200; index++) lines.push(`  Node ${index}`);
    const doc = parse(lines.join("\n")).doc;
    const started = performance.now();
    const { svg } = make(doc);
    const elapsed = performance.now() - started;
    console.log(`200 nodes rendered in ${elapsed.toFixed(1)} ms`);
    expect(svg.querySelectorAll(".pq-node")).toHaveLength(200);
    expect(elapsed).toBeLessThan(3000);
  });
});
