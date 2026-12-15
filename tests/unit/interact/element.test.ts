import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { RulesAid } from "../../../src/presets/rules-aid";

function makeHost(window: Window): HTMLElement {
  const host = window.document.createElement("div");
  window.document.body.append(host);
  return host as unknown as HTMLElement;
}

describe("public element classes", () => {
  test("RulesAid owns the host, theme and messages", () => {
    const window = new Window();
    const host = makeHost(window);
    const tree = new RulesAid(host, { title: "Turn tree" });

    expect(host.classList.contains("pq-tree")).toBe(true);
    expect(host.getAttribute("data-theme")).toBe("pandaqi");
    expect(host.getAttribute("lang")).toBe("en");
    expect(host.getAttribute("dir")).toBe("ltr");
    expect(host.getAttribute("aria-label")).toBe("Turn tree");

    const events: unknown[] = [];
    host.addEventListener("pq:doc", (event) => {
      events.push((event as unknown as { detail: unknown }).detail);
    });

    const result = tree.load("---\nstart: start\n---\n\nStart @start\n  Next\n    Done\n");
    expect(result.doc.format).toBe("outline");
    expect(tree.doc.nodes).toHaveLength(3);
    expect(host.getAttribute("data-start")).toBe("start");
    expect(host.getAttribute("data-direction")).toBe("right");
    expect(events).toHaveLength(1);
    expect(tree.errors).toEqual([]);
    expect(tree.toText()).toContain("Start @start");
  });

  test("front matter display hints apply until the host changes one", () => {
    const window = new Window();
    const host = makeHost(window);
    const tree = new RulesAid(host, {});
    tree.load(
      "---\nstart: start\ntheme: neutral\ndirection: right\nedgeStyle: orthogonal\nmotion: reduced\n---\n\nStart @start\n  Next\n",
    );
    expect(host.getAttribute("data-theme")).toBe("neutral");
    expect(tree.direction).toBe("right");
    expect(tree.edgeStyle).toBe("orthogonal");
    expect(tree.settings.motion).toBe("reduced");

    tree.setDirection("down");
    tree.load("---\nstart: start\ndirection: right\n---\n\nStart @start\n  Next\n");
    expect(tree.direction).toBe("down");

    // A second document without hints returns the hints to their defaults.
    tree.load("---\n---\n\nStart @start\n  Next\n");
    expect(host.getAttribute("data-theme")).toBe("pandaqi");
    expect(tree.direction).toBe("down");
    expect(tree.edgeStyle).toBe("curve");
  });

  test("options override the theme and locale", () => {
    const window = new Window();
    const host = makeHost(window);
    const tree = new RulesAid(host, { theme: "neutral", locale: "nl" });
    expect(host.getAttribute("data-theme")).toBe("neutral");
    expect(host.getAttribute("lang")).toBe("nl");
    expect(tree.messages.locale).toBe("nl");
  });

  test("auto mounts data-rules-aid hosts and skips rulebook content", async () => {
    const window = new Window();
    const { mountAll } = await import("../../../src/entries/auto");

    window.document.body.innerHTML = "<div data-rules-aid>Start\n  Next</div>";
    const trees = mountAll(window.document as unknown as ParentNode);
    expect(trees).toHaveLength(1);
    expect(window.document.querySelector("[data-rules-aid]")?.getAttribute("data-pq-mounted")).toBe("");

    window.document.body.innerHTML =
      '<div class="rulebook-shell"><div data-rules-aid>Start</div></div>';
    expect(mountAll(window.document as unknown as ParentNode)).toHaveLength(0);
  });

  test("the rulebook adapter mounts inside its content root", async () => {
    const window = new Window();
    const { mountRulebookTrees } = await import("../../../src/entries/rulebook");
    window.document.body.innerHTML =
      '<div class="rulebook-shell"><div id="rulebook-content"><div data-rules-aid>Start</div></div></div>';

    const content = window.document.querySelector("#rulebook-content") as unknown as HTMLElement;
    const trees = mountRulebookTrees({ api: { node: content } });
    expect(trees).toHaveLength(1);
    expect(
      window.document.querySelector("[data-rules-aid]")?.getAttribute("data-pq-mounted"),
    ).toBe("");
  });

  test("the rulebook adapter needs an api instead of the whole document", async () => {
    const window = new Window();
    const { mountRulebookTrees } = await import("../../../src/entries/rulebook");
    window.document.body.innerHTML =
      '<div class="rulebook-shell"><div id="rulebook-content"><div data-rules-aid>Start</div></div></div>';

    expect(mountRulebookTrees({})).toEqual([]);
    expect(window.document.querySelector("[data-rules-aid]")?.hasAttribute("data-pq-mounted")).toBe(
      false,
    );
  });
});
