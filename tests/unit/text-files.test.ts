import { describe, expect, test } from "bun:test";
import { looksLikeSource } from "../../src/ui/tree";

describe("a rules tree in a plain text file", () => {
  test.each(["game.ruletree", "game.md", "game.markdown", "game.txt", "game.text?v=2"])("%s is read as a file to load", (name) => {
    expect(looksLikeSource(name)).toBe(true);
  });

  test("a line of rules is not an address", () => {
    expect(looksLikeSource("Roll the die.")).toBe(false);
  });
});
