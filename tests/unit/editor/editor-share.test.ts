import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { GameTree } from "../../../src/presets/game-tree";
import { enableEditing } from "../../../src/entries/editor";
import { en } from "../../../src/i18n/messages/en";
import { registerMessages } from "../../../src/i18n/translate";
import {
  SHARE_MAX_LENGTH,
  decodeShare,
  encodeShare,
  hashHasShare,
  hashText,
  readShare,
} from "../../../src/lib/share";

// These tests read English labels synchronously. Load the table up front, as a
// host that knows its language would.
registerMessages(en);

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
`;

function makeTree(text = SOURCE) {
  const window = new Window();
  const host = window.document.createElement("div");
  window.document.body.append(host);
  const tree = new GameTree(host as unknown as HTMLElement, { text });
  const editor = enableEditing(tree, { text, storage: false });
  return { window, host: host as unknown as HTMLElement, tree, editor };
}

function field(host: HTMLElement, name: string): HTMLInputElement | HTMLTextAreaElement {
  const element = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `[data-field="${name}"]`,
  );
  if (!element) throw new Error(`Missing field ${name}`);
  return element;
}

function click(host: HTMLElement, label: string): void {
  const button = [...host.querySelectorAll("button")].find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (!button) throw new Error(`Missing button ${label}`);
  button.click();
}

describe("share links", () => {
  test("round-trip Unicode text", () => {
    const text = "---\ntitle: Kip & Ei → één\n---\n\nStart @start\n";
    const encoded = encodeShare(text)!;
    expect(encoded).not.toContain("+");
    expect(encoded).not.toContain("/");
    expect(encoded).not.toContain("=");
    expect(decodeShare(encoded)).toBe(text);
  });

  test("refuse large and broken values", () => {
    expect(encodeShare("x".repeat(SHARE_MAX_LENGTH + 1))).toBeUndefined();
    expect(decodeShare("not base64!!")).toBeUndefined();
    expect(decodeShare("")).toBeUndefined();
    expect(decodeShare("a".repeat(SHARE_MAX_LENGTH * 2))).toBeUndefined();
  });

  test("read a hash and hash a document", () => {
    const text = "Start\n  Next\n";
    const hash = `#pq-tree=${encodeShare(text)}`;
    expect(hashHasShare(hash)).toBe(true);
    expect(readShare(hash)).toBe(text);
    expect(readShare("#other=1")).toBeUndefined();
    expect(readShare("")).toBeUndefined();
    expect(hashText(text)).toBe(hashText(text));
    expect(hashText(text)).not.toBe(hashText("Start\n  Other\n"));
  });
});

describe("editor over a Diagram", () => {
  test("enable, select a node and edit its text", () => {
    const { window, host, tree, editor } = makeTree();
    expect(tree.mode).toBe("edit");
    expect(editor.isEnabled).toBe(true);
    expect(host.querySelector(".pq-editor")?.hasAttribute("hidden")).toBe(false);
    expect(tree.getSelection()).toBe("turn");

    const text = field(host, "text");
    text.value = "Your turn";
    text.dispatchEvent(new window.Event("change") as unknown as Event);
    expect(tree.doc.nodes.find((node) => node.id === "turn")?.text).toBe("Your turn");
    expect(editor.getText()).toContain("Your turn");
    editor.destroy();
  });

  test("add a child, then undo and redo", () => {
    const { window, host, tree, editor } = makeTree();
    const before = tree.doc.nodes.length;
    click(host, "Add child");
    expect(tree.doc.nodes.length).toBe(before + 1);
    const added = tree.getSelection()!;
    expect(tree.doc.nodes.find((node) => node.id === added)?.text).toBe("New step");

    tree.element.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "z",
        ctrlKey: true,
        bubbles: true,
      }) as unknown as Event,
    );
    expect(tree.doc.nodes.length).toBe(before);

    tree.element.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "z",
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
      }) as unknown as Event,
    );
    expect(tree.doc.nodes.length).toBe(before + 1);
    editor.destroy();
  });

  test("click a line, then Delete removes the edge", () => {
    const { window, host, tree, editor } = makeTree();
    const edges = tree.doc.edges.length;
    const group = host.querySelector<SVGGElement>('.pq-edge[data-edge-from="turn"][data-edge-to="roll"]');
    expect(group).not.toBeNull();
    group?.dispatchEvent(
      new window.MouseEvent("click", { bubbles: true, cancelable: true }) as unknown as Event,
    );
    expect(host.querySelector('[data-field="edgeStyle"]')).not.toBeNull();

    tree.element.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "Delete", bubbles: true }) as unknown as Event,
    );
    expect(tree.doc.edges.length).toBe(edges - 1);
    expect(
      tree.doc.edges.some((edge) => edge.from === "turn" && edge.to === "roll"),
    ).toBe(false);
    expect(tree.doc.edges.some((edge) => edge.to === "roll")).toBe(false);
    editor.destroy();
  });

  test("connect two nodes with the panel", () => {
    const { window, host, tree, editor } = makeTree();
    const before = tree.doc.edges.length;
    click(host, "Connect");
    const target = host.querySelector<SVGGElement>('.pq-node[data-node-id="trade"]');
    target?.dispatchEvent(new window.Event("click", { bubbles: true }) as unknown as Event);
    expect(tree.doc.edges.length).toBe(before + 1);
    expect(
      tree.doc.edges.some((edge) => edge.from === "turn" && edge.to === "trade"),
    ).toBe(true);
    editor.destroy();
  });

  test("delete a node with the two-click confirmation", () => {
    const { window, host, tree, editor } = makeTree();
    const before = tree.doc.nodes.length;
    const remove = () => host.querySelector<HTMLButtonElement>(".pq-button--danger")!;
    remove().click();
    expect(tree.doc.nodes.length).toBe(before);
    remove().click();
    expect(tree.doc.nodes.length).toBe(before - 1);
    expect(tree.doc.nodes.some((node) => node.id === "turn")).toBe(false);
    editor.destroy();
  });

  test("switch the format and keep the graph", () => {
    const { window, host, tree, editor } = makeTree();
    const ids = tree.doc.nodes.map((node) => node.id);
    const select = host.querySelector<HTMLSelectElement>('[data-field="format"]')!;
    select.value = "headings";
    select.dispatchEvent(new window.Event("change") as unknown as Event);
    expect(tree.doc.format).toBe("headings");
    expect(editor.getText()).toContain("format: headings");
    expect(tree.doc.nodes.map((node) => node.id)).toEqual(ids);
    editor.destroy();
  });

  test("a seven-level tree stays an outline", () => {
    const deep = [
      "Level one @one",
      "  Level two",
      "    Level three",
      "      Level four",
      "        Level five",
      "          Level six",
      "            Level seven",
    ].join("\n");
    const { window, host, tree, editor } = makeTree(deep);
    const select = host.querySelector<HTMLSelectElement>('[data-field="format"]')!;
    select.value = "headings";
    select.dispatchEvent(new window.Event("change") as unknown as Event);
    expect(tree.doc.format).toBe("outline");
    expect(editor.getText()).not.toContain("format: headings");
    editor.destroy();
  });

  test("disable returns to read mode and removes the panel", () => {
    const { window, host, tree, editor } = makeTree();
    editor.disable();
    expect(tree.mode).toBe("read");
    expect(editor.isEnabled).toBe(false);
    expect(host.querySelector(".pq-editor")).toBeNull();
    expect(host.querySelector<HTMLButtonElement>('[data-action="edit"]')?.textContent).toContain(
      "Edit",
    );

    editor.enable();
    expect(tree.mode).toBe("edit");
    expect(host.querySelector(".pq-editor")).not.toBeNull();
    editor.destroy();
  });

  test("the document stays parseable after every operation", () => {
    const { window, host, tree, editor } = makeTree();
    click(host, "Add child");
    const note = field(host, "note");
    note.value = "One action.";
    note.dispatchEvent(new window.Event("change") as unknown as Event);
    const text = editor.getText();
    const reparsed = new GameTree(host.ownerDocument.createElement("div") as unknown as HTMLElement, {
      text,
    });
    expect(reparsed.doc.nodes.map((node) => node.id)).toEqual(tree.doc.nodes.map((node) => node.id));
    expect(reparsed.errors).toEqual([]);
    editor.destroy();
  });
});
