import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, describe as facts, newWork } from "../../../src/core/describe";
import { localizedSource, localeOfSource } from "../../../src/ui/tree";

const example = (name: string) => readFileSync(join(import.meta.dir, "../../../examples", name), "utf8");

describe("a tree as a work", () => {
  test("the example checks and describes itself", () => {
    expect(check(example("turn.ruletree"), "turn.ruletree").ok).toBe(true);
    const info = facts(example("turn.ruletree"));
    expect(info.title).toBe("Your turn");
    expect(info.id).toBe("your-turn");
    expect(info.count.steps).toBeGreaterThan(2);
  });

  test("a mistake says where, why and how to fix it", () => {
    const answer = check(example("broken.ruletree"), "broken.ruletree");
    expect(answer.ok).toBe(false);
    for (const problem of answer.problems) {
      expect(problem.line).toBeGreaterThan(0);
      expect(problem.what && problem.why && problem.fix).toBeTruthy();
    }
  });

  test("a new work passes its own check", () => {
    expect(check(newWork("my-game"), "my-game.rulesaid").problems).toEqual([]);
  });

  test(".rulesaid is read like .ruletree, also per language", () => {
    expect(localizedSource("trees/turn.rulesaid", "nl")).toBe("trees/turn.nl.rulesaid");
    expect(localizedSource("trees/turn.rulesaid.md", "nl")).toBe("trees/turn.nl.rulesaid.md");
    expect(localeOfSource("trees/turn.de.rulesaid")).toBe("de");
    expect(localizedSource("trees/turn.ruletree", "nl")).toBe("trees/turn.nl.ruletree");
  });
});
