import { describe, expect, test } from "bun:test";
import type { Measure, TextStyle } from "../../../src/layout/contract";
import { emptyDoc } from "../../../src/model/types";
import {
  mediaReservation,
  measureNode,
  resolveLayoutOptions,
  splitRuns,
  wrapText,
} from "../../../src/layout";

const style: TextStyle = {
  fontFamily: "mono",
  fontSize: 10,
  fontWeight: 500,
  lineHeight: 1.4,
  padX: 10,
  padY: 8,
};

const measure: Measure = (text, current) =>
  text.length * current.fontSize * (current.fontWeight >= 600 ? 0.62 : 0.56);

function ctx(overrides: Record<string, unknown> = {}) {
  const options = resolveLayoutOptions({ measure, ...overrides });
  return { measure, options };
}

describe("text runs", () => {
  test("bold and italic markers become runs", () => {
    const runs = splitRuns("a **bold** and *italic* end");
    expect(runs.map((run) => [run.text, run.bold, run.italic])).toEqual([
      ["a ", false, false],
      ["bold", true, false],
      [" and ", false, false],
      ["italic", false, true],
      [" end", false, false],
    ]);
  });

  test("triple markers toggle both, escapes stay literal", () => {
    const runs = splitRuns("***both*** and \\*plain\\*");
    expect(runs).toEqual([
      { text: "both", bold: true, italic: true },
      { text: " and *plain*", bold: false, italic: false },
    ]);
  });

  test("an unmatched marker stays text", () => {
    expect(splitRuns("2 * 3 * 4")).toEqual([
      { text: "2 * 3 * 4", bold: false, italic: false },
    ]);
  });
});

describe("wrapping", () => {
  test("greedy wrap keeps every character", () => {
    const lines = wrapText("one two three four", style, measure, 60);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((line) => line.map((run) => run.text).join("")).join(" ")).toBe(
      "one two three four",
    );
  });

  test("a long word breaks at characters", () => {
    const lines = wrapText("abcdefghijklmnop", style, measure, 30);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      const text = line.map((run) => run.text).join("");
      expect(measure(text, style)).toBeLessThanOrEqual(30.001);
    }
    expect(lines.map((line) => line.map((run) => run.text).join("")).join("")).toBe(
      "abcdefghijklmnop",
    );
  });

  test("an empty text still has one line", () => {
    expect(wrapText("", style, measure, 40)).toEqual([
      [{ text: "", bold: false, italic: false }],
    ]);
  });
});

describe("media", () => {
  test("defaults by position and kind", () => {
    expect(mediaReservation({ position: "left" })).toEqual({
      position: "left",
      width: 64,
      height: 64,
    });
    expect(mediaReservation({ position: "left", icon: "start" })).toEqual({
      position: "left",
      width: 24,
      height: 24,
    });
    expect(mediaReservation({ position: "top", image: "./banner.png" })).toEqual({
      position: "top",
      width: 96,
      height: 48,
    });
    expect(mediaReservation({ position: "background", image: "./a.png" })).toBeUndefined();
  });

  test("a left image makes the box wider, a top image taller", () => {
    const doc = emptyDoc();
    const node = { id: "a", text: "Hello", kind: "action" };
    const base = measureNode(node, ctx(), "rounded").box;
    const left = measureNode(
      { ...node, media: { position: "left", image: "./a.png" } },
      ctx(),
      "rounded",
    ).box;
    const top = measureNode(
      { ...node, media: { position: "top", image: "./a.png" } },
      ctx(),
      "rounded",
    ).box;
    expect(left.w).toBeGreaterThan(base.w);
    expect(left.h).toBeGreaterThan(base.h);
    expect(left.h).toBeGreaterThanOrEqual(64 + 24);
    expect(top.h).toBeGreaterThan(base.h);
    expect(top.w).toBeGreaterThanOrEqual(base.w);
  });

  test("a node with a top banner reserves its width", () => {
    const doc = emptyDoc();
    const box = measureNode(
      {
        id: "a",
        text: "Hi",
        kind: "action",
        media: { position: "top", image: "./a.png", width: 220, height: 60 },
      },
      ctx(),
      "rounded",
    ).box;
    expect(box.w).toBeGreaterThanOrEqual(240);
    expect(box.h).toBeGreaterThanOrEqual(60 + 16 + 10);
  });

  test("a box stays within min and max width", () => {
    const doc = emptyDoc();
    const box = measureNode(
      { id: "a", text: "A very long sentence that must wrap at the maximum width", kind: "action" },
      ctx(),
      "rounded",
    ).box;
    expect(box.w).toBeGreaterThanOrEqual(120);
    expect(box.w).toBeLessThanOrEqual(240);
    expect(box.lines.length).toBeGreaterThan(1);
  });
});
