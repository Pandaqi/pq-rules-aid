import { describe, expect, test } from "bun:test";
import { parse } from "../../../src/parser";
import { parentOf, roots } from "../../../src/model/doc";
import { codes, errors, fixture, warnings } from "../helpers";

describe("outline parser", () => {
  test("the branch-loop fixture parses with no errors", () => {
    const { doc, diagnostics } = parse(fixture("trees/branch-loop.ruletree"), {
      filename: "trees/branch-loop.ruletree",
    });
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.format).toBe("outline");
    expect(doc.indent).toBe("spaces");
    expect(doc.meta.title).toBe("Taking a Turn");
    expect(doc.meta.start).toBe("turn");
    expect(doc.meta.theme).toBe("pandaqi");
    expect(doc.meta.direction).toBe("down");
    expect(doc.nodes).toHaveLength(11);
    expect(doc.edges).toHaveLength(14);

    const byId = new Map(doc.nodes.map((node) => [node.id, node]));
    expect(byId.get("seven")?.kind).toBe("decision");
    expect(byId.get("turn")?.kind).toBe("action");
    expect(byId.get("act")?.note).toBe("Exactly one action per turn.");
    expect(byId.get("act")?.rule).toBe("gameplay");
    expect(byId.get("move-the-robber")?.text).toBe("Move the robber");

    const moveEdge = doc.edges.find((edge) => edge.to === "move-the-robber");
    expect(moveEdge?.label).toBe("yes");
    expect(moveEdge?.role).toBe("child");
    expect(
      doc.edges.some(
        (edge) => edge.role === "link" && edge.from === "end-your-turn" && edge.to === "turn",
      ),
    ).toBe(true);
    expect(doc.edges.some((edge) => edge.from === "pay-the-cost" && edge.to === "act")).toBe(true);
    expect(
      doc.edges.some(
        (edge) => edge.from === "seven" && edge.to === "move-the-robber" && edge.role === "child",
      ),
    ).toBe(true);
  });

  test("tabs and spaces land on the same 4-column levels", () => {
    const { doc, diagnostics } = parse(fixture("trees/tabs-mixed.ruletree"));
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.indent).toBe("tabs");
    const parent = new Map(doc.nodes.map((node) => [node.id, parentOf(doc, node.id)?.id]));
    expect(parent.get("root")).toBeUndefined();
    expect(parent.get("tab-child")).toBe("root");
    expect(parent.get("mixed-child")).toBe("tab-child");
    expect(parent.get("tab-deep")).toBe("mixed-child");
    expect(parent.get("space-child")).toBe("root");
  });

  test("a tab after a space advances to the next tab stop", () => {
    const { doc, diagnostics } = parse("Root\n \tChild\n    Sibling\n");
    expect(errors(diagnostics)).toEqual([]);
    const parent = new Map(doc.nodes.map((node) => [node.id, parentOf(doc, node.id)?.id]));
    expect(parent.get("child")).toBe("root");
    expect(parent.get("sibling")).toBe("root");
  });

  test("the common indent is stripped and a bad dedent is reported", () => {
    const { doc } = parse("  Root\n    Child\n");
    expect(doc.nodes.map((node) => node.text)).toEqual(["Root", "Child"]);

    const bad = parse("Root\n    Deep\n  Bad\n");
    expect(codes(bad.diagnostics)).toContain("E_INDENT");
    expect(bad.diagnostics.find((entry) => entry.code === "E_INDENT")?.line).toBe(3);
    const badParent = bad.doc.nodes.find((node) => node.id === "bad");
    expect(badParent).toBeDefined();
  });

  test("--> is a jump, while -> and => are ordinary text", () => {
    const arrow = parse("Trade 2 -> 1 for a city").doc.nodes[0];
    expect(arrow.text).toBe("Trade 2 -> 1 for a city");

    const pair = parse("Trade 2 => 1 for a city").doc.nodes[0];
    expect(pair.text).toBe("Trade 2 => 1 for a city");

    const quoted = parse('"Roll a 6 --> draw a card"').doc.nodes[0];
    expect(quoted.text).toBe("Roll a 6 --> draw a card");
    expect(quoted.id).toBe("roll-a-6-draw-a-card");
  });

  test("auto IDs slug, cut and avoid collisions", () => {
    const { doc } = parse("Roll the Dice!\nSame\nSame\n!!!\nNode");
    expect(doc.nodes.map((node) => node.id)).toEqual([
      "roll-the-dice",
      "same",
      "same-2",
      "node",
      "node-2",
    ]);
  });

  test("explicit IDs win and duplicates are reported", () => {
    const { doc, diagnostics } = parse("One @a\nTwo @a\n");
    expect(codes(diagnostics)).toContain("E_DUP_ID");
    expect(doc.nodes.map((node) => node.id)).toEqual(["a", "two"]);
    expect(doc.nodes[0].explicitId).toBe(true);
    expect(doc.nodes[1].explicitId).toBeUndefined();
  });

  test("an explicit link to one's own child keeps the child edge", () => {
    const { doc, diagnostics } = parse("Parent @p\n  [more] --> @child\n  Child @child\n");
    expect(codes(diagnostics)).toContain("W_DUP_EDGE");
    const edge = doc.edges.find((candidate) => candidate.from === "p" && candidate.to === "child");
    expect(edge?.role).toBe("child");
    expect(parentOf(doc, "child")?.id).toBe("p");
    expect(roots(doc).map((node) => node.id)).toEqual(["p"]);
  });

  test("forward references, merges, self-loops and cycles", () => {
    const { doc, diagnostics } = parse(
      "A @a\n  [loop] --> @a\n  [next] --> @b\n  B\nB @b\n  [back] --> @a\n",
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.edges.some((edge) => edge.from === "a" && edge.to === "a" && edge.label === "loop")).toBe(true);
    expect(doc.edges.some((edge) => edge.from === "a" && edge.to === "b")).toBe(true);
    expect(doc.edges.some((edge) => edge.from === "b" && edge.to === "a")).toBe(true);
  });

  test("a start node inside the outline keeps its whole root", () => {
    const { doc, diagnostics } = parse("Root\n  Middle\n    Leaf\n");
    doc.meta.start = "middle";
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes.map((node) => node.text)).toEqual(["Root", "Middle", "Leaf"]);
  });

  test("a jump line needs a parent", () => {
    const { diagnostics } = parse("--> @a\nOne @a\n");
    expect(codes(diagnostics)).toContain("E_JUMP_NO_PARENT");
  });

  test("attributes before or after an inline jump stay with the node", () => {
    const before = parse('Start {note: "before"} --> @next\nNext @next').doc;
    expect(before.nodes[0].note).toBe("before");
    expect(before.edges[0].to).toBe("next");

    const after = parse('Start --> @next {note: "after"}\nNext @next').doc;
    expect(after.nodes[0].note).toBe("after");
    expect(after.edges[0].to).toBe("next");
  });

  test("front matter keeps quoted values, colons and free keys", () => {
    const { doc } = parse(
      '---\ntitle: "My: Game"\nstart: turn\nplayers: "2-4"\ncustom: "a;b"\n---\n\nTurn @turn\n',
    );
    expect(doc.meta.title).toBe("My: Game");
    expect(doc.meta.players).toBe("2-4");
    expect(doc.meta.custom).toBe("a;b");
    expect(doc.meta.format).toBeUndefined();
    expect(doc.format).toBe("outline");

    const bare = parse("Start");
    expect(bare.doc.meta).toEqual({});
    expect(bare.doc.format).toBe("outline");
  });

  test("the label attribute alone labels the incoming edge", () => {
    const { doc, diagnostics } = parse("Root\n  Child {label: yes}");
    expect(doc.edges[0].label).toBe("yes");
    expect(codes(diagnostics)).not.toContain("W_DUP_LABEL");
  });

  test("a quoted bracket line is text, and a bracket prefix is a label", () => {
    const { doc } = parse('Root\n  [yes] "A [bracket] start"');
    expect(doc.nodes[1].text).toBe("A [bracket] start");
    expect(doc.edges[0].label).toBe("yes");
  });

  test("multiple roots are separate components and warn once each", () => {
    const { doc, diagnostics } = parse(fixture("trees/second-root.ruletree"));
    expect(errors(diagnostics)).toEqual([]);
    expect(warnings(diagnostics).filter((entry) => entry.code === "W_UNREACHABLE")).toHaveLength(2);
    expect(doc.nodes).toHaveLength(4);
  });
});
