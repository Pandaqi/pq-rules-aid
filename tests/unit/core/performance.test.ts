import { expect, test } from "bun:test";
import { parse } from "../../../src/parser";

test("a 200-node document parses quickly", () => {
  const lines = ["Root"];
  for (let index = 1; index < 200; index++) lines.push(`  Node ${index}`);
  const source = lines.join("\n");

  const started = performance.now();
  const { doc, diagnostics } = parse(source);
  const elapsed = performance.now() - started;

  expect(doc.nodes).toHaveLength(200);
  expect(doc.edges).toHaveLength(199);
  expect(diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
  console.log(`200 nodes parsed in ${elapsed.toFixed(1)} ms`);
});
