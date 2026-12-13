import { describe, expect, test } from "bun:test";
import { parse, stringify, stringifyChecked } from "../../../src/parser";
import { graphOf, VALID_FIXTURES, VALID_TEMPLATES } from "../helpers";
import { fixture, template, errors } from "../helpers";

describe("writer", () => {
  for (const name of [...VALID_FIXTURES, ...VALID_TEMPLATES]) {
    test(`round-trips ${name}`, () => {
      const source = name.startsWith("catan") || name.startsWith("wingspan")
        ? template(name)
        : fixture(name);
      const first = parse(source, { filename: name });
      expect(errors(first.diagnostics)).toEqual([]);
      const text = stringify(first.doc);
      const second = parse(text);
      expect(errors(second.diagnostics)).toEqual([]);
      expect(graphOf(second.doc)).toEqual(graphOf(first.doc));
      expect(stringify(second.doc)).toBe(text);
    });
  }

  test("writes the known front matter keys first", () => {
    const { doc } = parse(fixture("trees/branch-loop.gametree"));
    const text = stringify(doc);
    expect(text.startsWith(
      "---\ntitle: Taking a Turn\nstart: turn\ntheme: pandaqi\ndirection: down\n---\n\n",
    )).toBe(true);
    expect(text.endsWith("\n")).toBe(true);
  });

  test("switching to headings keeps the graph and writes format: headings", () => {
    const first = parse(fixture("trees/branch-loop.gametree"));
    const text = stringify(first.doc, { format: "headings" });
    expect(text).toContain("format: headings");
    const second = parse(text);
    expect(errors(second.diagnostics)).toEqual([]);
    expect(second.doc.format).toBe("headings");
    expect(graphOf(second.doc)).toEqual(graphOf(first.doc));
    expect(stringify(second.doc, { format: "outline" })).not.toContain("format:");
  });

  test("tabs survive and indent: tabs forces tabs", () => {
    const { doc } = parse(fixture("trees/tabs-mixed.gametree"));
    const text = stringify(doc);
    expect(text).toContain("indent: tabs");
    expect(text).toContain("\tTab child");
    const forced = stringify(doc, { indent: "tabs" });
    expect(forced).toContain("\tTab child");
    expect(parse(forced).doc.indent).toBe("tabs");
  });

  test("a start node in the second root writes that root first", () => {
    const { doc } = parse(
      "---\nstart: start\n---\n\nFirst\n  A\nSecond\n  Start @start\n    B\n",
    );
    const text = stringify(doc);
    const firstLine = text.split("\n").find((line) => line && !line.startsWith("---") && !line.includes(":"));
    expect(firstLine).toBe("Second");
    const again = parse(text);
    expect(errors(again.diagnostics)).toEqual([]);
    expect(again.doc.nodes.map((node) => node.id).sort()).toEqual(
      doc.nodes.map((node) => node.id).sort(),
    );
    const edgeKeys = (target: typeof doc) =>
      graphOf(target)
        .edges.map((edge) => `${edge.from}->${edge.to}:${edge.role}`)
        .sort();
    expect(edgeKeys(again.doc)).toEqual(edgeKeys(doc));
  });

  test("a seven-level document falls back to outline with a warning", () => {
    const source = "One\n  Two\n    Three\n      Four\n        Five\n          Six\n            Seven\n";
    const { doc } = parse(source);
    const checked = stringifyChecked(doc, { format: "headings" });
    expect(checked.diagnostics.map((entry) => entry.code)).toEqual(["W_FORMAT_FALLBACK"]);
    expect(checked.text).not.toContain("#######");
    const again = parse(checked.text);
    expect(errors(again.diagnostics)).toEqual([]);
    expect(graphOf(again.doc)).toEqual(graphOf(doc));
    expect(stringify(doc, { format: "headings" })).toBe(checked.text);
  });

  test("text that would be read as syntax is quoted", () => {
    const texts = [
      "Roll a 6 => draw a card",
      "Roll a 6 --> draw a card",
      "[bracket] start",
      "# not a heading",
      "Send mail @home",
      "A { brace",
      'A "quote"',
    ];
    for (const text of texts) {
      const doc = { meta: {}, nodes: [{ id: "node", text, kind: "action" }], edges: [] };
      const written = stringify(doc);
      const again = parse(written);
      expect(again.doc.nodes[0]?.text).toBe(text);
    }

    const jump = stringify({
      meta: {},
      nodes: [{ id: "node", text: "Roll a 6 --> draw a card", kind: "action" }],
      edges: [],
    });
    expect(jump).toContain('"Roll a 6 --> draw a card"');

    const pair = stringify({
      meta: {},
      nodes: [{ id: "node", text: "Roll a 6 => draw a card", kind: "action" }],
      edges: [],
    });
    expect(pair).toContain("Roll a 6 => draw a card");
    expect(pair).not.toContain('"Roll a 6 => draw a card"');
  });

  test("heading node attributes become key => value lines", () => {
    const doc = parse(
      '---\nformat: headings\n---\n\n# act: Act {note: "x"; rule: gameplay}\n',
    ).doc;
    const text = stringify(doc);
    expect(text).toContain("note => x");
    expect(text).toContain("rule => gameplay");
    expect(text).not.toContain("{note:");
    const again = parse(text).doc;
    expect(again.nodes[0].note).toBe("x");
    expect(again.nodes[0].rule).toBe("gameplay");
  });

  test("a heading with attributes can use an inline jump", () => {
    const doc = parse(
      '---\nformat: headings\n---\n\n# start: Start\n## pay: Pay {note: "x"}\n--> @start\n',
    ).doc;
    const text = stringify(doc);
    expect(text).toContain("## pay: Pay --> @start");
    expect(text).toContain("note => x");
    const again = parse(text).doc;
    expect(again.nodes[1].note).toBe("x");
    expect(again.edges.find((edge) => edge.role === "link")?.to).toBe("start");
  });

  test("a heading text that starts like a tag gets an explicit ID", () => {
    const doc = { meta: {}, nodes: [{ id: "note-this", text: "Note: this", kind: "action" }], edges: [] };
    const text = stringify(doc, { format: "headings" });
    expect(text).toContain("note-this: Note: this");
    expect(parse(text).doc.nodes[0].id).toBe("note-this");
  });

  test("long or deep edge attributes stay on their own jump line", () => {
    const doc = parse(
      'Start @start\n  Go\n    [yes] --> @end {edgeStyle: orthogonal; edgeDash: dashed; arrow: both; width: 2}\n  End @end\n',
    ).doc;
    const text = stringify(doc);
    expect(text).toContain("[yes] --> @end {edgeStyle: orthogonal; edgeDash: dashed; arrow: both; width: 2}");
    expect(parse(text).doc.edges.find((edge) => edge.label === "yes")?.width).toBe(2);
  });

  test("a headings document keeps indent: tabs", () => {
    const { doc } = parse("---\nformat: headings\nindent: tabs\n---\n\n# One\n## Two\n");
    expect(doc.indent).toBe("tabs");
    const text = stringify(doc);
    expect(text).toContain("indent: tabs");
    expect(parse(text).doc.indent).toBe("tabs");
  });

  test("a hand-built ID that would not regenerate is written", () => {
    const doc = {
      meta: {},
      nodes: [{ id: "custom-id", text: "Hello world", kind: "action" }],
      edges: [],
    };
    const outline = stringify(doc);
    expect(outline).toContain("@custom-id");
    expect(parse(outline).doc.nodes[0].id).toBe("custom-id");

    const headings = stringify(doc, { format: "headings" });
    expect(headings).toContain("custom-id: Hello world");
    expect(parse(headings).doc.nodes[0].id).toBe("custom-id");
  });

  test("the writer never throws on an empty document", () => {
    expect(stringify({ meta: {}, nodes: [], edges: [] })).toBe("");
    expect(stringifyChecked({ meta: {}, nodes: [], edges: [] }).diagnostics).toEqual([]);
  });
});
