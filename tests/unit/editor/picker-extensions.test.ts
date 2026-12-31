import { describe, expect, test } from "bun:test";

describe("opening a rules file", () => {
  test("takes any plain text file", async () => {
    const source = await Bun.file(new URL("../../../src/editor/editor.ts", import.meta.url)).text();
    const accept = /fileInput\.accept = "([^"]*)"/.exec(source)?.[1]?.split(",") ?? [];
    for (const extension of [".ruletree", ".rulesaid", ".md", ".markdown", ".txt", ".text", "text/plain", "text/markdown"]) {
      expect(accept).toContain(extension);
    }
  });
});
