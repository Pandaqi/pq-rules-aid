import { describe, expect, test } from "bun:test";
import { parse, stringifyChecked } from "../../../src/parser";
import { DIAGNOSTIC_CODES } from "../../../src/model/types";
import { en } from "../../../src/i18n/messages/en";
import { formatDiagnostic } from "../../../src/i18n/translate";
import { codes } from "../helpers";

function codesOf(source: string, filename?: string): string[] {
  return codes(parse(source, { filename }).diagnostics);
}

describe("diagnostics", () => {
  test("every code has an English message", () => {
    for (const code of DIAGNOSTIC_CODES) {
      expect(typeof en.codes[code]).toBe("string");
      expect(en.codes[code].length).toBeGreaterThan(10);
    }
  });

  test("errors", () => {
    expect(codesOf("Root\n    Deep\n  Bad\n")).toContain("E_INDENT");
    expect(codesOf("One @a\nTwo @a\n")).toContain("E_DUP_ID");
    expect(codesOf("Start\n  Go --> @nowhere\n")).toContain("E_UNKNOWN_REF");
    expect(codesOf("Start\n  {note: x}\n")).toContain("E_EMPTY_TEXT");
    expect(codesOf('Start\n  Bad {note "no colon"}\n')).toContain("E_ATTR");
    expect(codesOf("---\nstart: ghost\n---\n\nStart\n")).toContain("E_START");
    expect(codesOf("---\nformat: mindmap\n---\n\nStart\n")).toContain("E_FORMAT");
    expect(codesOf("--> @a\nOne @a\n")).toContain("E_JUMP_NO_PARENT");
    expect(codesOf("# One\n####### Seven\n", "x.gametree.md")).toContain("E_HEADING_DEPTH");
  });

  test("warnings", () => {
    expect(codesOf("# A\n### C\n## D\n", "x.gametree.md")).toContain("W_HEADING_SKIP");
    expect(codesOf("# 2: Two\n", "x.gametree.md")).toContain("W_BAD_TAG");
    expect(codesOf("Root\n  [yes] Child {label: no}\n")).toContain("W_DUP_LABEL");
    expect(codesOf("A\nB\n")).toContain("W_UNREACHABLE");
    expect(codesOf("Done?\n")).toContain("W_NO_OUTCOMES");
    expect(codesOf("A\n  [x] --> @b\n  [y] --> @b\nB @b\n")).toContain("W_DUP_EDGE");
    expect(codesOf("A {foo: bar}\n")).toContain("W_UNKNOWN_ATTR");
    expect(codesOf("A {shape: blob}\n")).toContain("W_UNKNOWN_SHAPE");
    expect(codesOf("A {arrow: sideways}\n")).toContain("W_UNKNOWN_EDGE");
    expect(codesOf('A {image: "javascript:alert(1)"}\n')).toContain("W_BAD_URL");
    expect(codesOf('A {kind: "Bad Kind"}\n')).toContain("W_BAD_KIND");

    const deep = parse("One\n  Two\n    Three\n      Four\n        Five\n          Six\n            Seven\n").doc;
    expect(stringifyChecked(deep, { format: "headings" }).diagnostics.map((entry) => entry.code)).toContain(
      "W_FORMAT_FALLBACK",
    );
  });

  test("an unknown reference names the line and suggests close IDs", () => {
    const { diagnostics } = parse("Start\n  Go --> @star\n");
    const unknown = diagnostics.find((entry) => entry.code === "E_UNKNOWN_REF");
    expect(unknown?.line).toBe(2);
    expect(unknown && formatDiagnostic(unknown, en)).toContain("@start");
  });

  test("format falls back to outline and the file still opens", () => {
    const { doc, diagnostics } = parse("---\nformat: mindmap\n---\n\nStart\n");
    expect(codes(diagnostics)).toContain("E_FORMAT");
    expect(doc.format).toBe("outline");
    expect(doc.nodes[0].text).toBe("Start");
  });

  test("broken text never throws", () => {
    const sources = [
      '"unclosed',
      "[unclosed",
      "{note: unclosed",
      "Root @",
      "Root = > @x",
      "Root {note: \"a\"",
      "Root\n   @",
      "#",
      "#######",
    ];
    for (const source of sources) {
      const result = parse(source);
      expect(Array.isArray(result.doc.nodes)).toBe(true);
    }
  });
});
