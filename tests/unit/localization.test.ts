import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { GameTree, baseSource, localeOfSource, localizedSource } from "../../src/presets/game-tree";

describe("tree file localization", () => {
  test("a base file gets a language variant", () => {
    expect(localizedSource("trees/turn.gametree", "nl")).toBe("trees/turn.nl.gametree");
    expect(localizedSource("trees/turn.gametree.md", "nl")).toBe("trees/turn.nl.gametree.md");
    expect(localizedSource("trees/turn.gametree?raw=1", "nl")).toBe(
      "trees/turn.nl.gametree?raw=1",
    );
  });

  test("an explicit English file swaps its language segment", () => {
    expect(localizedSource("trees/turn.en.gametree", "nl")).toBe("trees/turn.nl.gametree");
    expect(localizedSource("trees/turn.en.gametree", "en")).toBe("trees/turn.en.gametree");
    expect(localizedSource("trees/turn.nl.gametree", "en")).toBe("trees/turn.en.gametree");
  });

  test("the base file and source locale are recoverable", () => {
    expect(baseSource("trees/turn.en.gametree")).toBe("trees/turn.gametree");
    expect(baseSource("trees/turn.nl.gametree.md")).toBe("trees/turn.gametree.md");
    expect(baseSource("trees/turn.gametree")).toBeUndefined();
    expect(localeOfSource("trees/turn.nl.gametree")).toBe("nl");
    expect(localeOfSource("trees/turn.gametree")).toBeUndefined();
  });

  test("English uses the base file and other URLs pass through", () => {
    expect(localizedSource("trees/turn.gametree", "en")).toBe("trees/turn.gametree");
    expect(localizedSource("trees/turn.json", "nl")).toBeUndefined();
  });

  test("GameTree loads the language variant once", async () => {
    const window = new Window();
    const calls: string[] = [];
    (window as unknown as { fetch: typeof fetch }).fetch = (async (url: string) => {
      calls.push(url);
      return {
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => `---\ntitle: NL\n---\n\nWat wil je doen? @turn\n  Actie\n`,
      };
    }) as unknown as typeof fetch;
    const host = window.document.createElement("div");
    window.document.body.append(host);
    const tree = new GameTree(host as unknown as HTMLElement, {
      src: "turn.gametree",
      locale: "nl",
    });
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(calls).toEqual(["turn.nl.gametree"]);
    expect(tree.doc.meta.title).toBe("NL");
    expect(tree.doc.nodes[0]?.text).toBe("Wat wil je doen?");
  });
});
