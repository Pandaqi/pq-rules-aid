import { describe, expect, test } from "bun:test";
import { parse, stringify } from "../../../src/parser";
import { markSequence } from "../../../src/model/sequence";
import { visibleChildrenOf } from "../../../src/model/doc";

const TEXT = [
  "Night falls @night",
  "  1. The seer checks a player @seer",
  "  2. The witch acts @witch",
  "    [heal] Save the victim @heal",
  "    [wait] Do nothing @wait",
  "  3. Everyone wakes up @day",
].join("\n");

describe("numbered steps", () => {
  test("numbered siblings happen in order", () => {
    const { doc, diagnostics } = parse(TEXT);
    expect(diagnostics).toEqual([]);
    const marked = markSequence(doc);
    const next = (id: string) => visibleChildrenOf(marked, id).map((node) => node.id);
    expect(next("night")).toEqual(["seer"]);
    expect(next("seer")).toEqual(["witch"]);
    // Both choices lead on to the next step, not back up the list.
    expect(marked.edges.filter((edge) => edge.to === "day" && !edge.sequence).map((edge) => edge.from)).toEqual(["heal", "wait"]);
    expect(doc.nodes.map((node) => node.step ?? 0)).toEqual([0, 1, 2, 0, 0, 3]);
    expect(doc.nodes[1].text).toBe("The seer checks a player");
  });

  test("a single numbered line stays ordinary text", () => {
    const { doc } = parse("Pick one\n  3. Era\n  Stop");
    expect(doc.nodes[1].text).toBe("3. Era");
    expect(doc.nodes[1].step).toBeUndefined();
  });

  test("the written form keeps the order and the numbers", () => {
    const first = parse(TEXT).doc;
    const second = parse(stringify(first)).doc;
    expect(second.nodes.map((node) => [node.id, node.step])).toEqual(first.nodes.map((node) => [node.id, node.step]));
    expect(second.edges.map((edge) => `${edge.from}>${edge.to}`).sort()).toEqual(first.edges.map((edge) => `${edge.from}>${edge.to}`).sort());
  });
});
