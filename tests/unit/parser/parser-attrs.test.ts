import { describe, expect, test } from "bun:test";
import { parse } from "../../../src/parser";
import { codes, errors, fixture } from "../helpers";

describe("attributes", () => {
  test("node, media, group and edge attributes are read", () => {
    const { doc, diagnostics } = parse(fixture("trees/attrs.ruletree"));
    expect(errors(diagnostics)).toEqual([]);
    const byId = new Map(doc.nodes.map((node) => [node.id, node]));
    const start = byId.get("start");
    expect(start?.note).toBe("The first step");
    expect(start?.rule).toBe("intro");
    expect(start?.group).toBe("setup");
    expect(start?.classes).toEqual(["warn", "tip"]);
    expect(start?.kind).toBe("step");
    expect(start?.shape).toBe("pill");

    const question = byId.get("question");
    expect(question?.kind).toBe("decision");
    expect(question?.media).toEqual({
      position: "left",
      icon: "question",
      width: 24,
      height: 24,
    });

    const goEdge = doc.edges.find((edge) => edge.to === "go");
    expect(goEdge?.label).toBe("yes");
    expect(goEdge?.icon).toBe("info");
    expect(goEdge?.style).toBe("orthogonal");
    expect(goEdge?.dash).toBe("dashed");
    expect(goEdge?.arrow).toBe("both");
    expect(goEdge?.width).toBe(2);
    expect(goEdge?.ports).toEqual({ from: "bottom", to: "top" });
    expect(goEdge?.labelPos).toBe(0.3);

    const wait = byId.get("wait");
    expect(wait?.shape).toBe("none");
    expect(wait?.note).toBe("Ends here");
    expect(wait?.size).toEqual({ w: 180, h: 64 });
    expect(doc.edges.some((edge) => edge.to === "wait")).toBe(true);
  });

  test("media positions and URLs round-trip through the model", () => {
    const { doc, diagnostics } = parse(fixture("trees/media.ruletree"));
    expect(errors(diagnostics)).toEqual([]);
    const media = doc.nodes.map((node) => node.media);
    expect(media[0]).toBeUndefined();
    expect(media[1]).toEqual({
      position: "left",
      image: "https://example.com/photo.jpg",
      alt: "A photo",
      width: 120,
      height: 80,
    });
    expect(media[2]).toEqual({ position: "left", icon: "start" });
    expect(media[3]?.position).toBe("top");
    expect(media[3]?.image).toBe("./banner.png");
    expect(media[3]?.height).toBe(48);
    expect(media[4]?.position).toBe("background");
  });

  test("numbers are clamped on a root", () => {
    const { doc } = parse("A {width: 99; labelPos: 2; w: 10; h: 900; x: 12.4; y: -3}");
    expect(doc.edges[0]).toBeUndefined();
    expect(doc.nodes[0].attrs?.width).toBe("8");
    expect(doc.nodes[0].attrs?.labelPos).toBe("1");
    expect(doc.nodes[0].size).toEqual({ w: 40, h: 800 });
    expect(doc.nodes[0].pos).toEqual({ x: 12, y: -3 });
  });

  test("edge numbers clamp on the edge itself", () => {
    const { doc } = parse("A\n  B {width: 99; labelPos: 2}");
    const edge = doc.edges[0];
    expect(edge.width).toBe(8);
    expect(edge.labelPos).toBe(1);
  });

  test("an unsafe image URL is dropped with a warning", () => {
    const { doc, diagnostics } = parse('A {image: "javascript:alert(1)"}');
    expect(codes(diagnostics)).toContain("W_BAD_URL");
    expect(doc.nodes[0].media).toBeUndefined();
  });

  test("unknown keys, shapes, edge values and kinds warn and fall back", () => {
    const { doc, diagnostics } = parse(
      'A {foo: bar; shape: blob; edgeStyle: wavy; kind: "Bad Kind"}',
    );
    expect(codes(diagnostics)).toContain("W_UNKNOWN_ATTR");
    expect(codes(diagnostics)).toContain("W_UNKNOWN_SHAPE");
    expect(codes(diagnostics)).toContain("W_UNKNOWN_EDGE");
    expect(codes(diagnostics)).toContain("W_BAD_KIND");
    expect(doc.nodes[0].kind).toBe("action");
    expect(doc.nodes[0].shape).toBeUndefined();
    expect(doc.nodes[0].attrs?.foo).toBe("bar");
    expect(doc.nodes[0].attrs?.edgeStyle).toBe("wavy");
    expect(doc.nodes[0].attrs?.shape).toBe("blob");
  });

  test("edge keys on a root are kept and do nothing", () => {
    const { doc, diagnostics } = parse("A {edgeStyle: orthogonal; arrow: both}");
    expect(errors(diagnostics)).toEqual([]);
    expect(doc.nodes[0].attrs?.edgeStyle).toBe("orthogonal");
    expect(doc.nodes[0].attrs?.arrow).toBe("both");
  });

  test("a bracket label wins over a label attribute", () => {
    const { doc, diagnostics } = parse("Root\n  [yes] Child {label: no}");
    expect(codes(diagnostics)).toContain("W_DUP_LABEL");
    expect(doc.edges[0].label).toBe("yes");
  });

  test("attribute values keep semicolons and braces when quoted", () => {
    const { doc } = parse('A {note: "One; two } three"}');
    expect(doc.nodes[0].note).toBe("One; two } three");
  });
});
