import { describe, expect, test } from "bun:test";
import type { GraphDoc } from "../../../src/model/types";
import { parse } from "../../../src/parser";
import { stringify } from "../../../src/parser";
import { History } from "../../../src/editor/history";
import {
  addEdge,
  addNode,
  moveNode,
  readableId,
  removeEdge,
  removeNode,
  resizeNode,
  setDocFormat,
  setMeta,
  setStart,
  uniqueNodeId,
  updateEdge,
  updateNode,
} from "../../../src/model/ops";
import { childrenOf, getStart, nodeById, roots } from "../../../src/model/doc";

const SOURCE = `---
title: Turn
start: turn
---

Turn @turn
  Roll @roll
    Rolled a 7? @seven
      [yes] Robber --> @turn
  Act @act
    Trade
  End @end
`;

function sample(): GraphDoc {
  return parse(SOURCE, { filename: "sample.ruletree" }).doc;
}

function snapshot(doc: GraphDoc): string {
  return JSON.stringify(doc);
}

function ids(doc: GraphDoc): string[] {
  return doc.nodes.map((node) => node.id);
}

describe("pure document operations", () => {
  test("readable ids never collide", () => {
    expect(readableId("Roll a 6!")).toBe("roll-a-6");
    expect(readableId("???")).toBe("node");
    const doc = sample();
    expect(uniqueNodeId(doc, "Turn")).toBe("turn-2");
    expect(uniqueNodeId(doc, "Brand new")).toBe("brand-new");
  });

  test("addNode inserts a child after the parent's last child", () => {
    const doc = sample();
    const before = snapshot(doc);
    const { doc: next, id } = addNode(doc, { parentId: "act", text: "Wait" });
    expect(snapshot(doc)).toBe(before);
    expect(next).not.toBe(doc);
    expect(nodeById(next, id)?.text).toBe("Wait");
    expect(childrenOf(next, "act").map((node) => node.id)).toEqual(["trade", "wait"]);
    expect(next.edges.some((edge) => edge.role === "child" && edge.to === id)).toBe(true);
    expect(ids(next).indexOf(id)).toBe(ids(next).indexOf("trade") + 1);
  });

  test("addNode derives the kind and adds a root at the end", () => {
    const { doc, id } = addNode(sample(), { text: "New turn?" });
    expect(nodeById(doc, id)?.kind).toBe("decision");
    expect(doc.nodes[doc.nodes.length - 1]?.id).toBe(id);
    expect(getStart(doc)?.id).toBe("turn");
  });

  test("updateNode patches fields and clears empty values", () => {
    const doc = sample();
    const before = snapshot(doc);
    let next = updateNode(doc, "act", {
      text: "Take one action",
      note: "Exactly one.",
      kind: "decision",
      shape: "diamond",
      classes: ["warn", "tip"],
      rule: "gameplay",
      group: "Turn",
    });
    expect(snapshot(doc)).toBe(before);
    const node = nodeById(next, "act")!;
    expect(node.text).toBe("Take one action");
    expect(node.note).toBe("Exactly one.");
    expect(node.kind).toBe("decision");
    expect(node.shape).toBe("diamond");
    expect(node.classes).toEqual(["warn", "tip"]);
    expect(node.rule).toBe("gameplay");
    expect(node.group).toBe("Turn");

    next = updateNode(next, "act", {
      note: "",
      rule: null,
      group: " ",
      classes: [],
      shape: null,
    });
    const cleared = nodeById(next, "act")!;
    expect(cleared.note).toBeUndefined();
    expect(cleared.rule).toBeUndefined();
    expect(cleared.group).toBeUndefined();
    expect(cleared.classes).toBeUndefined();
    expect(cleared.shape).toBeUndefined();
  });

  test("updateNode ignores an empty text and an invalid kind", () => {
    const doc = sample();
    const next = updateNode(doc, "act", { text: "   ", kind: "Not Valid!" });
    expect(nodeById(next, "act")?.text).toBe("Act");
    expect(nodeById(next, "act")?.kind).toBe("action");
  });

  test("removeNode deletes its edges and turns its children into roots", () => {
    const doc = sample();
    const before = snapshot(doc);
    const next = removeNode(doc, "act");
    expect(snapshot(doc)).toBe(before);
    expect(nodeById(next, "act")).toBeUndefined();
    expect(next.edges.some((edge) => edge.from === "act" || edge.to === "act")).toBe(false);
    expect(roots(next).map((node) => node.id)).toContain("trade");
    expect(setStart(next, "trade").meta.start).toBe("trade");
  });

  test("removing the start clears the start meta", () => {
    const next = removeNode(sample(), "turn");
    expect(next.meta.start).toBeUndefined();
    expect(nodeById(next, "turn")).toBeUndefined();
  });

  test("addEdge prevents duplicates but accepts a self-loop", () => {
    const doc = sample();
    const first = addEdge(doc, "act", "turn");
    expect(first.added).toBe(true);
    expect(addEdge(first.doc, "act", "turn").added).toBe(false);
    expect(addEdge(doc, "act", "act").added).toBe(true);
    const next = first.doc;
    expect(new Set(next.edges.map((edge) => edge.id)).size).toBe(next.edges.length);
    expect(next.edges.find((edge) => edge.from === "act" && edge.to === "turn")?.role).toBe("link");
  });

  test("addEdge refuses a missing endpoint", () => {
    const doc = sample();
    expect(addEdge(doc, "act", "missing").added).toBe(false);
    expect(addEdge(doc, "missing", "act").added).toBe(false);
  });

  test("removeEdge keeps the rest and reindexes ids", () => {
    const doc = sample();
    const next = removeEdge(doc, "robber", "turn");
    expect(next.edges.some((edge) => edge.from === "robber" && edge.to === "turn")).toBe(false);
    expect(next.edges.find((edge) => edge.from === "roll" && edge.to === "seven")?.role).toBe("child");
    expect(removeEdge(doc, "robber", "turn")).not.toBe(doc);
    expect(removeEdge(doc, "robber", "turn")).not.toBe(doc);
  });

  test("updateEdge sets and clamps values", () => {
    const doc = updateEdge(sample(), "seven", "robber", {
      label: "yes",
      icon: "check",
      style: "orthogonal",
      dash: "dashed",
      arrow: "both",
      width: 99,
      ports: { from: "right", to: "left" },
      labelPos: 2,
    });
    const edge = doc.edges.find((candidate) => candidate.from === "seven")!;
    expect(edge.label).toBe("yes");
    expect(edge.icon).toBe("check");
    expect(edge.style).toBe("orthogonal");
    expect(edge.dash).toBe("dashed");
    expect(edge.arrow).toBe("both");
    expect(edge.width).toBe(8);
    expect(edge.ports).toEqual({ from: "right", to: "left" });
    expect(edge.labelPos).toBe(1);

    const cleared = updateEdge(doc, "seven", "robber", {
      label: "",
      icon: null,
      style: null,
      ports: null,
      width: null,
    }).edges.find((candidate) => candidate.from === "seven")!;
    expect(cleared.label).toBeUndefined();
    expect(cleared.icon).toBeUndefined();
    expect(cleared.style).toBeUndefined();
    expect(cleared.ports).toBeUndefined();
    expect(cleared.width).toBeUndefined();
  });

  test("moveNode and resizeNode pin and clamp, then reset", () => {
    const doc = sample();
    const before = snapshot(doc);
    let next = moveNode(doc, "act", { x: 10.4, y: 20.6 });
    expect(snapshot(doc)).toBe(before);
    expect(nodeById(next, "act")?.pos).toEqual({ x: 10, y: 21 });
    next = resizeNode(next, "act", { w: 5, h: 5000 });
    expect(nodeById(next, "act")?.size).toEqual({ w: 40, h: 800 });
    next = moveNode(next, "act", null);
    next = resizeNode(next, "act", null);
    expect(nodeById(next, "act")?.pos).toBeUndefined();
    expect(nodeById(next, "act")?.size).toBeUndefined();
  });

  test("setStart, setMeta and setDocFormat return new documents", () => {
    const doc = sample();
    expect(setStart(doc, "missing")).toBe(doc);
    const started = setStart(doc, "act");
    expect(started.meta.start).toBe("act");
    expect(getStart(started)?.id).toBe("act");

    expect(setMeta(doc, "title", "  New title ").meta.title).toBe("New title");
    expect(setMeta(doc, "title", "").meta.title).toBeUndefined();
    expect(setMeta(doc, "players", "2-4").meta.players).toBe("2-4");

    const headings = setDocFormat(doc, "headings");
    expect(headings.format).toBe("headings");
    expect(doc.format).toBe("outline");
  });

  test("every operation survives a write and a re-parse", () => {
    let doc = sample();
    doc = updateNode(doc, "act", { note: "One action.", group: "Turn", shape: "pill" });
    doc = addNode(doc, { parentId: "act", text: "Wait" }).doc;
    doc = addEdge(doc, "trade", "end", "done").doc;
    doc = updateEdge(doc, "trade", "end", { dash: "dashed", ports: { from: "right", to: "left" } });
    doc = moveNode(doc, "trade", { x: 40, y: 60 });
    doc = resizeNode(doc, "trade", { w: 200, h: 80 });
    const text = stringify(doc, { format: "outline" });
    const again = parse(text, { format: "outline" }).doc;
    expect(again.nodes.map((node) => node.id)).toEqual(doc.nodes.map((node) => node.id));
    const pairs = (target: GraphDoc) =>
      target.edges.map((edge) => `${edge.from}->${edge.to}`).sort();
    expect(pairs(again)).toEqual(pairs(doc));
    expect(nodeById(again, "act")?.note).toBe("One action.");
    expect(nodeById(again, "trade")?.pos).toEqual({ x: 40, y: 60 });
    expect(again.edges.find((edge) => edge.from === "trade" && edge.to === "end")?.dash).toBe(
      "dashed",
    );
  });
});

describe("undo history", () => {
  test("undo and redo restore the same document", () => {
    const first = sample();
    const second = updateNode(first, "act", { text: "Changed" });
    const history = new History<GraphDoc>(50);
    history.push(first);
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);

    const undone = history.undo(second)!;
    expect(snapshot(undone)).toBe(snapshot(first));
    expect(history.canRedo).toBe(true);

    const redone = history.redo(undone)!;
    expect(snapshot(redone)).toBe(snapshot(second));
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);
  });

  test("the stack keeps the last 50 snapshots and clears redo on a new change", () => {
    const doc = sample();
    const history = new History<GraphDoc>(3);
    for (let index = 0; index < 5; index++) history.push({ ...doc, meta: { step: String(index) } });
    const undone = [history.undo(doc), history.undo(doc), history.undo(doc), history.undo(doc)];
    expect(undone.filter(Boolean)).toHaveLength(3);
    history.push(doc);
    expect(history.canRedo).toBe(false);
  });
});
