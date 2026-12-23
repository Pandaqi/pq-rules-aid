import { describe, expect, test } from "bun:test";
import type { GraphDoc } from "../../../src/model/types";
import { briefDoc, isLargeTree, viewDoc, viewLevels } from "../../../src/model/brief";
import {
  childrenOf,
  findOverlaps,
  getDirection,
  getStart,
  isReachable,
  maxDepth,
  parentOf,
  pathFromStart,
  roots,
  sources,
  visibleChildrenOf,
} from "../../../src/model/doc";
import { markSequence } from "../../../src/model/sequence";

function makeDoc(): GraphDoc {
  return {
    meta: { start: "b", direction: "right" },
    nodes: [
      { id: "a", text: "A", kind: "action" },
      { id: "b", text: "B", kind: "action" },
      { id: "c", text: "C", kind: "decision" },
    ],
    edges: [
      { id: "a->b:0", from: "a", to: "b", role: "child" },
      { id: "b->c:0", from: "b", to: "c", role: "link" },
      { id: "c->a:0", from: "c", to: "a", role: "link" },
    ],
  };
}

describe("brief view", () => {
  test("keeps the first levels and tags each cut branch", () => {
    const doc: GraphDoc = {
      meta: { start: "a" },
      nodes: [
        { id: "a", text: "A", kind: "action" },
        { id: "b", text: "B", kind: "action" },
        { id: "c", text: "C", kind: "decision" },
        { id: "d", text: "D", kind: "action" },
        { id: "e", text: "E", kind: "end" },
      ],
      edges: [
        { id: "a-b", from: "a", to: "b", role: "child" },
        { id: "b-c", from: "b", to: "c", role: "child" },
        { id: "b-d", from: "b", to: "d", role: "child" },
        { id: "c-e", from: "c", to: "e", role: "child" },
      ],
    };
    const brief = briefDoc(doc, { target: 1 });
    // The short view follows the entry chain to the first real choice and
    // shows both options, instead of hiding the question's answers.
    expect(brief.nodes.map((node) => node.id)).toEqual(["a", "b", "c", "d"]);
    expect(brief.nodes[2].briefMore).toBe(1);
    expect(brief.nodes[3].briefMore).toBeUndefined();
    expect(doc.nodes[1].briefMore).toBeUndefined();
    expect(brief.edges.map((edge) => edge.id)).toEqual(["a-b", "b-c", "b-d"]);
  });

  test("follows a single chain to the first real choice", () => {
    const doc: GraphDoc = {
      meta: { start: "a" },
      nodes: ["a", "b", "c", "d", "e"].map((id) => ({ id, text: id, kind: "action" })),
      edges: [
        { id: "a-b", from: "a", to: "b", role: "child" },
        { id: "b-c", from: "b", to: "c", role: "child" },
        { id: "c-d", from: "c", to: "d", role: "child" },
        { id: "c-e", from: "c", to: "e", role: "child" },
      ],
    };
    const brief = briefDoc(doc, { target: 1 });
    expect(brief.nodes.map((node) => node.id)).toEqual(["a", "b", "c", "d", "e"]);
  });

  test("auto marks a big or deep tree", () => {
    const small = makeDoc();
    expect(isLargeTree(small)).toBe(false);
    const big = {
      ...small,
      nodes: Array.from({ length: 20 }, (_, index) => ({
        id: `n${index}`,
        text: `N${index}`,
        kind: "action",
      })),
    };
    expect(isLargeTree(big)).toBe(true);
  });
});

describe("model helpers", () => {
  test("roots only look at child edges, sources at every edge", () => {
    const doc = makeDoc();
    expect(roots(doc).map((node) => node.id)).toEqual(["a", "c"]);
    expect(sources(doc).map((node) => node.id)).toEqual([]);
  });

  test("parent and children come from the single child edge", () => {
    const doc = makeDoc();
    expect(parentOf(doc, "b")?.id).toBe("a");
    expect(parentOf(doc, "c")).toBeUndefined();
    expect(childrenOf(doc, "a").map((node) => node.id)).toEqual(["b"]);
  });

  test("start follows meta, then roots, then sources", () => {
    const doc = makeDoc();
    expect(getStart(doc)?.id).toBe("b");

    const noMeta = { ...doc, meta: {} };
    expect(getStart(noMeta)?.id).toBe("a");

    const noChildren: GraphDoc = {
      meta: {},
      nodes: [
        { id: "x", text: "X", kind: "action" },
        { id: "y", text: "Y", kind: "action" },
      ],
      edges: [{ id: "x->y:0", from: "x", to: "y" }],
    };
    expect(getStart(noChildren)?.id).toBe("x");

    const cycle: GraphDoc = {
      meta: {},
      nodes: [
        { id: "x", text: "X", kind: "action" },
        { id: "y", text: "Y", kind: "action" },
      ],
      edges: [
        { id: "x->y:0", from: "x", to: "y" },
        { id: "y->x:0", from: "y", to: "x" },
      ],
    };
    expect(getStart(cycle)?.id).toBe("x");
    expect(getStart({ meta: {}, nodes: [], edges: [] })).toBeUndefined();
  });

  test("direction falls back to down", () => {
    expect(getDirection(makeDoc())).toBe("right");
    expect(getDirection({ meta: { direction: "sideways" }, nodes: [], edges: [] })).toBe("down");
  });

  test("paths follow every edge and stay cycle safe", () => {
    const doc = makeDoc();
    expect(pathFromStart(doc)).toEqual(["b", "c", "a"]);
    expect(isReachable(doc, "a")).toBe(true);
  });

  test("maxDepth counts the child chain", () => {
    expect(maxDepth(makeDoc())).toBe(2);
    expect(maxDepth({ meta: {}, nodes: [], edges: [] })).toBe(0);
  });

  test("findOverlaps names intersecting boxes", () => {
    const boxes = new Map([
      ["a", { x: 0, y: 0, w: 10, h: 10 }],
      ["b", { x: 5, y: 5, w: 10, h: 10 }],
      ["c", { x: 20, y: 0, w: 5, h: 5 }],
    ]);
    expect(findOverlaps(boxes)).toEqual([{ a: "a", b: "b" }]);
  });

  test("a later sibling is a sequence shortcut, a choice stays", () => {
    const doc: GraphDoc = {
      meta: { start: "a" },
      nodes: [
        { id: "a", text: "A", kind: "action" },
        { id: "b", text: "B", kind: "action" },
        { id: "c", text: "C", kind: "action" },
      ],
      edges: [
        { id: "a-b", from: "a", to: "b", role: "child" },
        { id: "a-c", from: "a", to: "c", role: "child" },
        { id: "b-c", from: "b", to: "c", role: "link" },
      ],
    };
    const marked = markSequence(doc);
    expect(marked.edges.find((edge) => edge.id === "a-c")?.sequence).toBe(true);
    expect(visibleChildrenOf(marked, "a").map((node) => node.id)).toEqual(["b"]);
  });

  test("a choice loop is not a sequence, and an intermediate step is", () => {
    const loop: GraphDoc = {
      meta: { start: "a" },
      nodes: [
        { id: "a", text: "A", kind: "decision" },
        { id: "b", text: "B", kind: "action" },
        { id: "c", text: "C", kind: "action" },
      ],
      edges: [
        { id: "a-b", from: "a", to: "b", role: "child" },
        { id: "a-c", from: "a", to: "c", role: "child" },
        { id: "b-c", from: "b", to: "c", role: "child" },
        { id: "c-b", from: "c", to: "b", role: "child" },
      ],
    };
    expect(visibleChildrenOf(markSequence(loop), "a").map((node) => node.id)).toEqual(["b", "c"]);

    const chain: GraphDoc = {
      meta: { start: "a" },
      nodes: [
        { id: "a", text: "A", kind: "action" },
        { id: "b", text: "B", kind: "action" },
        { id: "c", text: "C", kind: "action" },
        { id: "d", text: "D", kind: "action" },
      ],
      edges: [
        { id: "a-b", from: "a", to: "b", role: "child" },
        { id: "b-c", from: "b", to: "c", role: "child" },
        { id: "b-d", from: "b", to: "d", role: "child" },
        { id: "c-d", from: "c", to: "d", role: "link" },
      ],
    };
    const marked = markSequence(chain);
    expect(marked.edges.find((edge) => edge.id === "b-d")?.sequence).toBe(true);
    expect(visibleChildrenOf(marked, "b").map((node) => node.id)).toEqual(["c"]);
  });
});

describe("view levels", () => {
  const chain = (count: number): GraphDoc => ({
    meta: { start: "n0" },
    nodes: Array.from({ length: count }, (_, i) => ({ id: `n${i}`, text: `N${i}`, kind: "action" })),
    edges: Array.from({ length: count - 1 }, (_, i) => ({ id: `e${i}`, from: `n${i}`, to: `n${i + 1}`, role: "child" as const })),
  });

  test("a small tree has no short view, a long one has a middle view", () => {
    // A single chain is followed to its end, so there is nothing to hide.
    expect(viewLevels(chain(20))).toEqual(["full"]);
    const fork = chain(20);
    fork.edges.push({ id: "x", from: "n1", to: "n19", role: "child" });
    expect(viewLevels(fork)).toEqual(["brief", "medium", "full"]);
  });

  test("opening a cut step shows what comes after it", () => {
    const fork = chain(20);
    fork.edges.push({ id: "x", from: "n1", to: "n19", role: "child" });
    const short = viewDoc(fork, "brief");
    const cut = short.nodes.find((node) => node.briefMore)!;
    const more = viewDoc(fork, "brief", new Set([cut.id]));
    expect(more.nodes.length).toBe(short.nodes.length + 1);
  });
});
