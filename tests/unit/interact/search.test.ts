import { beforeAll, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { loadMessages } from "../../../src/i18n/translate";
import { RulesAid } from "../../../src/presets/rules-aid";

beforeAll(async () => {
  await loadMessages("en");
});

const TEXT = [
  "Turn @turn",
  "  Roll the dice @roll",
  "    Seven? @seven",
  "      [yes] Move the robber @robber",
  "        Steal a card @steal",
  "      [no] Produce resources @produce",
  "          Wait a moment",
  "            Count your cards",
  "              Pass the dice",
  "                Draw a bonus",
  "                  Find the treasure @treasure",
].join("\n");

function mount(): { window: Window; host: HTMLElement; tree: RulesAid } {
  const window = new Window();
  const host = window.document.createElement("div");
  window.document.body.append(host);
  const tree = new RulesAid(host as unknown as HTMLElement, {
    locale: "en",
    persist: false,
  });
  tree.load(TEXT);
  return { window, host: host as unknown as HTMLElement, tree };
}

describe("tree search", () => {
  test("the toolbar opens the search and a result selects its step", () => {
    const { window, host, tree } = mount();
    (host.querySelector('[data-action="search"]') as HTMLButtonElement).click();
    const panel = host.querySelector<HTMLElement>(".pq-search");
    expect(panel?.hidden).toBe(false);

    const input = panel?.querySelector<HTMLInputElement>(".pq-search-input");
    if (!input) throw new Error("no search input");
    input.value = "robber";
    input.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);

    const results = panel?.querySelectorAll(".pq-search-result");
    expect(results?.length).toBe(1);
    expect(panel?.querySelector(".pq-search-status")?.textContent).toBe("1 match");

    (results?.[0] as HTMLButtonElement).click();
    expect(tree.getSelection()).toBe("robber");
    expect(panel?.hidden).toBe(true);
  });

  test("slash opens search and Escape closes it", () => {
    const { window, host } = mount();
    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "/", bubbles: true }) as unknown as Event,
    );
    expect(host.querySelector<HTMLElement>(".pq-search")?.hidden).toBe(false);
    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }) as unknown as Event,
    );
    expect(host.querySelector<HTMLElement>(".pq-search")?.hidden).toBe(true);
  });

  test("no match shows the empty message", () => {
    const { window, host } = mount();
    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "/", bubbles: true }) as unknown as Event,
    );
    const input = host.querySelector<HTMLInputElement>(".pq-search-input");
    if (!input) throw new Error("no search input");
    input.value = "zzzz";
    input.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
    expect(host.querySelector(".pq-search-status")?.textContent).toBe(
      "No step matches.",
    );
  });
});

describe("keyboard help", () => {
  test("switching to the brief tree refreshes the search and closes the panel", () => {
    const { window, host, tree } = mount();
    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "/", bubbles: true }) as unknown as Event,
    );
    const input = host.querySelector<HTMLInputElement>(".pq-search-input");
    if (!input) throw new Error("no search input");
    input.value = "treasure";
    input.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
    expect(host.querySelectorAll(".pq-search-result").length).toBe(1);

    tree.setBrief(true);
    expect(host.querySelector<HTMLElement>(".pq-search")?.hidden).toBe(true);
    expect(
      host.querySelector('[data-action="search"]')?.getAttribute("aria-pressed"),
    ).toBe("false");

    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "/", bubbles: true }) as unknown as Event,
    );
    input.value = "treasure";
    input.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
    expect(host.querySelectorAll(".pq-search-result").length).toBe(0);
    expect(host.querySelector(".pq-search-status")?.textContent).toBe("No step matches.");
  });

  test("question mark opens the shortcut sheet and Escape closes it", () => {
    const { window, host } = mount();
    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "?", bubbles: true }) as unknown as Event,
    );
    const help = host.querySelector<HTMLElement>(".pq-help");
    expect(help?.hidden).toBe(false);
    expect(help?.querySelectorAll(".pq-help-row").length).toBe(8);
    expect(help?.textContent).toContain("Find a step");

    host.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }) as unknown as Event,
    );
    expect(help?.hidden).toBe(true);
  });
});
