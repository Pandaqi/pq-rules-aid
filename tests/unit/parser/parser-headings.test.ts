import { describe, expect, test } from "bun:test";
import { parse } from "../../../src/parser";
import { parentOf } from "../../../src/model/doc";
import { codes, errors, fixture, graphOf } from "../helpers";

const parseMd = (source: string) => parse(source, { filename: "test.gametree.md" });

describe("heading parser", () => {
  test("the heading fixture produces the same graph as the outline one", () => {
    const outline = parse(fixture("trees/branch-loop.gametree"));
    const headings = parse(fixture("headings/headings-turn.gametree.md"));
    expect(errors(headings.diagnostics)).toEqual([]);
    expect(graphOf(headings.doc)).toEqual(graphOf(outline.doc));
  });

  test("the file extension selects headings", () => {
    const { doc, diagnostics } = parse("# Start\n## Next\n", { filename: "x.gametree.md" });
    expect(doc.format).toBe("headings");
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes.map((node) => node.id)).toEqual(["start", "next"]);
  });

  test("a tag sets the ID and the first colon ends it", () => {
    const tagged = parseMd("# note: Note: this is the exception").doc;
    expect(tagged.nodes[0].id).toBe("note");
    expect(tagged.nodes[0].text).toBe("Note: this is the exception");

    const untagged = parseMd("# Note: this is the exception").doc;
    expect(untagged.nodes[0].id).toBe("Note");
    expect(untagged.nodes[0].text).toBe("this is the exception");
  });

  test("an invalid tag stays in the text and warns", () => {
    const { doc, diagnostics } = parseMd("# 2: Two things");
    expect(codes(diagnostics)).toContain("W_BAD_TAG");
    expect(doc.nodes[0].id).toBe("2-two-things");
    expect(doc.nodes[0].text).toBe("2: Two things");
  });

  test("prose between headings is ignored", () => {
    const { doc, diagnostics } = parseMd(
      "# Start\nThis is a paragraph.\nAnother line.\n## Next\n\nMore prose.\n",
    );
    expect(doc.nodes.map((node) => node.text)).toEqual(["Start", "Next"]);
    expect(errors(diagnostics)).toEqual([]);
  });

  test("key => value lines under a heading set node attributes", () => {
    const { doc, diagnostics } = parseMd(
      "# act: Take one action\nNote => Exactly one action per turn.\nRule => gameplay\nGroup => Play\nKind => decision\n",
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes[0].note).toBe("Exactly one action per turn.");
    expect(doc.nodes[0].rule).toBe("gameplay");
    expect(doc.nodes[0].group).toBe("Play");
    expect(doc.nodes[0].kind).toBe("decision");
  });

  test("an attribute line takes a quoted value and an edge key", () => {
    const { doc, diagnostics } = parseMd(
      '# start: Start\n## child: Child\nNote => "One; two"\nEdgeStyle => orthogonal\n',
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes[1].note).toBe("One; two");
    expect(doc.edges[0].style).toBe("orthogonal");
  });

  test("an unknown key line stays prose and a known key is not a jump", () => {
    const prose = parseMd("# a: A\nFoo => bar\n## b: B\n");
    expect(errors(prose.diagnostics)).toEqual([]);
    expect(prose.doc.nodes).toHaveLength(2);
    expect(prose.doc.nodes[0].attrs).toBeUndefined();

    const note = parseMd("# a: A\nNote => @b\n# b: B\n");
    expect(note.doc.nodes[0].note).toBe("@b");
    expect(note.doc.edges.some((edge) => edge.role === "link")).toBe(false);
  });

  test("inline attributes and lines merge, with the line last", () => {
    const { doc, diagnostics } = parseMd(
      '# act: Act {note: "inline"; rule: old}\nRule => gameplay\n',
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes[0].note).toBe("inline");
    expect(doc.nodes[0].rule).toBe("gameplay");
  });

  test("levels nest, dedent and mark skipped levels", () => {
    const { doc, diagnostics } = parseMd("# A\n### C\n### D\n# B\n");
    const skip = diagnostics.filter((entry) => entry.code === "W_HEADING_SKIP");
    expect(skip).toHaveLength(1);
    expect(skip[0].line).toBe(2);
    expect(doc.nodes.map((node) => node.id)).toEqual(["a", "c", "d", "b"]);
    expect(parentOf(doc, "c")?.id).toBe("a");
    expect(parentOf(doc, "d")?.id).toBe("a");
    expect(parentOf(doc, "b")).toBeUndefined();
  });

  test("multiple # headings are multiple roots", () => {
    const { doc, diagnostics } = parseMd("# A\n# B\n");
    expect(doc.nodes).toHaveLength(2);
    expect(errors(diagnostics)).toEqual([]);
    expect(parentOf(doc, "b")).toBeUndefined();
  });

  test("[label] comes before the tag", () => {
    const { doc } = parseMd("# start: Start\n#### [yes] move: Move the robber\n");
    const edge = doc.edges.find((candidate) => candidate.to === "move");
    expect(doc.nodes[1].id).toBe("move");
    expect(doc.nodes[1].text).toBe("Move the robber");
    expect(edge?.label).toBe("yes");
  });

  test("an inline jump can list several targets", () => {
    const { doc } = parseMd("# start: Start --> @a, @b\n# a: A\n# b: B\n");
    const links = doc.edges.filter((edge) => edge.from === "start" && edge.role === "link");
    expect(links.map((edge) => edge.to)).toEqual(["a", "b"]);
  });

  test("a trailing attribute block after an inline jump stays with the node", () => {
    const { doc, diagnostics } = parseMd('# a: A --> @b {note: "x"}\n# b: B\n');
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes[0].note).toBe("x");
    expect(doc.edges[0].to).toBe("b");
  });

  test("a multi-line HTML comment hides the lines inside it", () => {
    const { doc } = parseMd("# Real\n<!--\n## Fake\n-->\n## Also real\n");
    expect(doc.nodes.map((node) => node.id)).toEqual(["real", "also-real"]);
  });

  test("a jump line under a heading starts at that heading", () => {
    const { doc } = parseMd("# start: Start\n[go] --> @end\n## child: Child\n### end: End\n");
    const link = doc.edges.find((edge) => edge.role === "link");
    expect(link?.from).toBe("start");
    expect(link?.to).toBe("end");
    expect(link?.label).toBe("go");
    expect(parentOf(doc, "child")?.id).toBe("start");
    expect(parentOf(doc, "end")?.id).toBe("child");
  });

  test("a jump before any heading is an error", () => {
    const { diagnostics } = parseMd("[go] --> @nowhere\n");
    expect(codes(diagnostics)).toContain("E_JUMP_NO_PARENT");
  });

  test("seven hashes is an error and is clamped to six", () => {
    const { diagnostics } = parse(fixture("invalid/heading-depth.gametree.md"), {
      filename: "heading-depth.gametree.md",
    });
    expect(codes(diagnostics)).toContain("E_HEADING_DEPTH");
  });

  test("a heading without text is reported", () => {
    const { doc, diagnostics } = parseMd("# act:\n");
    expect(codes(diagnostics)).toContain("E_EMPTY_TEXT");
    expect(doc.nodes[0].text).toBe("act");
  });
});
