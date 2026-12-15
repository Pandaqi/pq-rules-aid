import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { RulesAid, baseSource, localeOfSource, localizedSource } from "../../../src/presets/rules-aid";

describe("tree file localization", () => {
  test("a base file gets a language variant", () => {
    expect(localizedSource("trees/turn.ruletree", "nl")).toBe("trees/turn.nl.ruletree");
    expect(localizedSource("trees/turn.ruletree.md", "nl")).toBe("trees/turn.nl.ruletree.md");
    expect(localizedSource("trees/turn.ruletree?raw=1", "nl")).toBe(
      "trees/turn.nl.ruletree?raw=1",
    );
  });

  test("an explicit English file swaps its language segment", () => {
    expect(localizedSource("trees/turn.en.ruletree", "nl")).toBe("trees/turn.nl.ruletree");
    expect(localizedSource("trees/turn.en.ruletree", "en")).toBe("trees/turn.en.ruletree");
    expect(localizedSource("trees/turn.nl.ruletree", "en")).toBe("trees/turn.en.ruletree");
  });

  test("the base file and source locale are recoverable", () => {
    expect(baseSource("trees/turn.en.ruletree")).toBe("trees/turn.ruletree");
    expect(baseSource("trees/turn.nl.ruletree.md")).toBe("trees/turn.ruletree.md");
    expect(baseSource("trees/turn.ruletree")).toBeUndefined();
    expect(localeOfSource("trees/turn.nl.ruletree")).toBe("nl");
    expect(localeOfSource("trees/turn.ruletree")).toBeUndefined();
  });

  test("English uses the base file and other URLs pass through", () => {
    expect(localizedSource("trees/turn.ruletree", "en")).toBe("trees/turn.ruletree");
    expect(localizedSource("trees/turn.json", "nl")).toBeUndefined();
  });

  test("a texts entry wins over a source file", async () => {
    const window = new Window();
    const calls: string[] = [];
    (window as unknown as { fetch: typeof fetch }).fetch = (async (url: string) => {
      calls.push(url);
      return { ok: false, status: 404, statusText: "Not Found", text: async () => "" };
    }) as unknown as typeof fetch;
    const host = window.document.createElement("div");
    window.document.body.append(host);
    const tree = new RulesAid(host as unknown as HTMLElement, {
      texts: { de: "Deutscher Text @start\n  Weiter @next\n" },
      src: "turn.ruletree",
      locale: "de",
    });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(tree.doc.nodes[0]?.text).toBe("Deutscher Text");
    expect(calls).toEqual([]);
  });

  test("a table direction reaches the host without a code list", () => {
    const window = new Window();
    const host = window.document.createElement("div");
    window.document.body.append(host);
    new RulesAid(host as unknown as HTMLElement, {
      text: "Start @start\n  Next @next\n",
      locale: "he",
      messages: { locale: "he", name: "עברית", dir: "rtl" },
    });

    expect(host.getAttribute("dir")).toBe("rtl");
  });

  test("a lazy interface table reaches the tree and its chrome", async () => {
    const window = new Window();
    const host = window.document.createElement("div");
    window.document.body.append(host);
    const tree = new RulesAid(host as unknown as HTMLElement, {
      text: "Start @start\n  Next @next\n",
      locale: "de",
    });
    await new Promise((resolve) => setTimeout(resolve, 60));

    expect(tree.messages.locale).toBe("de");
    expect(tree.messages.name).toBe("Deutsch");
    expect(host.getAttribute("lang")).toBe("de");
    expect(host.querySelector(".pq-settings-title")?.textContent).toBe("Anzeigeeinstellungen");
  });

  test("RulesAid loads the language variant once", async () => {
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
    const tree = new RulesAid(host as unknown as HTMLElement, {
      src: "turn.ruletree",
      locale: "nl",
    });
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(calls).toEqual(["turn.nl.ruletree"]);
    expect(tree.doc.meta.title).toBe("NL");
    expect(tree.doc.nodes[0]?.text).toBe("Wat wil je doen?");
  });
});
