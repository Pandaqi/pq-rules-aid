import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Window } from "happy-dom";
import { RulesAid } from "../../../src/presets/rules-aid";
import { themeReady } from "../../../src/theme/wear";
import { cssFile } from "../helpers";

const ROOT = join(import.meta.dir, "../../..");
const THINGS = ["title", "panel", "button", "choice", "field", "picture", "tip", "label", "bar", "line"];
const TREE = "---\nstart: start\n---\n\nStart @start\n  Next\n    Done\n";

let engine: typeof import("../../../src/theme/engine/dress-generated.js");

beforeAll(async () => {
  engine = await import("../../../src/theme/engine/dress-generated.js");
});

const read = async (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const travel = async (name: string) => ({
  source: (await engine.readTheme(join(ROOT, "tests/travel", name, `${name}.theme`).replaceAll("\\", "/"), read))!,
});

function page(body = '<div id="tree"></div>', setup: (window: Window) => void = () => {}) {
  const window = new Window();
  window.document.body.innerHTML = body;
  setup(window);
  const host = window.document.querySelector("#tree") as unknown as HTMLElement;
  return { window, host, document: window.document as unknown as Document };
}

async function mount(options: Record<string, unknown> = {}, body?: string, setup?: (window: Window) => void) {
  const made = page(body, setup);
  const tree = new RulesAid(made.host, { text: TREE, persist: false, ...options } as never);
  await themeReady();
  const worn = () => made.document.querySelector("style[data-pq-theme-style]")?.textContent ?? "";
  return { ...made, tree, worn };
}

describe("without a theme a tree wears the neutral theme", () => {
  test("colours, dark values and font come from the core", async () => {
    const { host, worn, tree } = await mount();
    expect(host.getAttribute("data-theme")).toBe("neutral");
    expect(host.getAttribute("data-themed")).toBe("on");
    expect(worn()).toContain("--theme-paper:light-dark(#f7f4ef,#1c1a18)");
    expect(worn()).toContain('font-family: "Figtree"');
    expect(worn()).toContain('.display-mode-contrast .pq-tree[data-pq-theme=');
    expect(worn().slice(worn().indexOf("@media print{"))).toContain("--theme-paper:#ffffff");
    tree.destroy();
    expect(worn()).toBe("");
    expect(host.getAttributeNames().filter((one) => /^data-(pq|themed|wears|look)/.test(one))).toEqual([]);
  });

  test("a site with its own tokens, or a rulebook, keeps the Pandaqi look", async () => {
    const site = await mount({}, undefined, (window) => {
      window.document.head.innerHTML = "<style>:root{--pq-primary:#123456}</style>";
    });
    const rulebook = await mount({}, '<div class="rulebook-shell"><div id="tree"></div></div>');
    for (const one of [site, rulebook]) {
      expect(one.host.getAttribute("data-theme")).toBe("pandaqi");
      expect(one.worn()).toBe("");
      one.tree.destroy();
    }
  });

  test("inside a themed page the tree takes that theme and adds none", async () => {
    const { host, worn, tree } = await mount({}, '<div data-themed="on"><div id="tree"></div></div>');
    expect(host.getAttribute("data-theme")).toBe("neutral");
    expect(worn()).toBe("");
    tree.destroy();
  });

  for (const name of ["pandaqi", "playful"]) {
    test(`a tree that asks for ${name} looks as before`, async () => {
      const { host, worn, tree } = await mount({ theme: name });
      expect(host.getAttribute("data-theme")).toBe(name);
      expect(host.hasAttribute("data-themed")).toBe(false);
      expect(worn()).toBe("");
      tree.destroy();
    });
  }
});

describe("the travel test", () => {
  for (const name of ["ravenwood", "vincent"]) {
    test(`${name} dresses a tree without a change`, async () => {
      const theme = await travel(name);
      expect(engine.problems(theme.source)).toEqual([]);
      const { host, worn, tree, document } = await mount({ theme });
      expect(host.getAttribute("data-wears")!.split(" ").sort()).toEqual([...THINGS].sort());
      for (const thing of ["bar", "button", "panel", "field"]) {
        expect(document.querySelector(`[data-thing="${thing}"]`)).not.toBeNull();
      }
      expect(worn()).toContain("--theme-choice-ink:");
      expect(worn().slice(worn().indexOf("@media print{"))).toContain("--theme-paper:#ffffff");
      tree.destroy();
    });
  }

  test("the style maps every shared thing onto the tree", () => {
    const css = cssFile("src/theme/style.css");
    for (const thing of ["panel", "choice", "label", "button", "bar", "line", "picture", "title", "field", "tip"]) {
      expect(css).toContain(`var(--theme-${thing}-`);
    }
  });

  test("a theme can be named by the tree file, next to that file", async () => {
    const asked: string[] = [];
    const made = page();
    (made.window as unknown as { fetch: unknown }).fetch = async (path: unknown) => {
      asked.push(String(path));
      const theme = "## colors\npaper => #101820\nink => #f4f4f4\n";
      const text = String(path).endsWith(".theme") ? theme : `---\nstart: start\ntheme: forest\n---\n\nStart @start\n  Next\n`;
      return { ok: true, status: 200, statusText: "OK", text: async () => text };
    };
    const tree = new RulesAid(made.host, { src: "trees/turn.ruletree", persist: false });
    await tree.loadSource("trees/turn.ruletree");
    await themeReady();
    expect(asked).toContain("trees/themes/forest/forest.theme");
    expect(made.host.getAttribute("data-theme")).toBe("forest");
    expect(made.document.querySelector("style[data-pq-theme-style]")?.textContent).toContain("#101820");
    tree.destroy();
  });

  test("a theme path from the site root is not placed next to the tree file", async () => {
    const asked: string[] = [];
    const made = page();
    (made.window as unknown as { fetch: unknown }).fetch = async (path: unknown) => {
      asked.push(String(path));
      return { ok: true, status: 200, statusText: "OK", text: async () => (String(path).endsWith(".theme") ? "## colors\npaper => #101820\n" : TREE) };
    };
    const tree = new RulesAid(made.host, { src: "trees/turn.ruletree", theme: "/looks/night.theme", persist: false });
    await themeReady();
    expect(asked).toContain("/looks/night.theme");
    tree.destroy();
  });

  test("changing the theme live keeps the tree and leaves one style", async () => {
    const { host, tree, document, worn } = await mount({ theme: await travel("ravenwood") });
    const text = tree.toText();
    tree.setTheme(await travel("vincent"));
    await themeReady();
    expect(document.querySelectorAll("style[data-pq-theme-style]")).toHaveLength(1);
    expect(worn()).toContain("#f4ead4");
    expect(tree.toText()).toBe(text);
    tree.setTheme("playful");
    await themeReady();
    expect(worn()).toBe("");
    expect(host.getAttribute("data-theme")).toBe("playful");
    expect(document.querySelector("[data-thing]")).toBeNull();
    tree.destroy();
  });
});

describe("what moved here from the rulebook", () => {
  test("a tree in a dark or high contrast rulebook has its own values, on screen only", () => {
    const css = cssFile("src/theme/style.css");
    for (const mode of ["dark", "contrast"]) {
      expect(css).toContain(`.display-mode-${mode} .rulebook-aid-body .pq-tree`);
    }
    const before = css.slice(0, css.indexOf(".display-mode-dark .rulebook-aid-body .pq-tree"));
    expect(before.trimEnd().endsWith("@media screen {")).toBe(true);
  });
});

describe("the engine", () => {
  test("the vendored syntax and the built engine are up to date", async () => {
    const scripts = "../../../scripts/";
    const root = `${import.meta.dir}/../../../`;
    const vendor = `${root}../../../ecosystem/wayward-syntax/scripts/vendor.mjs`;
    const { stamp } = await import(`${scripts}generate-theme.mjs`);
    if (await Bun.file(vendor).exists()) expect(await (await import(vendor)).isInStep(root)).toBe(true);
    expect(engine.STAMP).toBe(stamp());
  });
});

describe("a tree in the rulebook text", () => {
  test("follows dark and high contrast like a tree in the panel", () => {
    const css = cssFile("src/theme/style.css");
    for (const mode of ["dark", "contrast"]) {
      expect(css).toContain(`.display-mode-${mode} .pq-tree[data-rulebook-inline][data-theme="pandaqi"]`);
      expect(css).toContain(`.display-mode-${mode} [data-rulebook-inline] .pq-tree[data-theme="pandaqi"]`);
    }
  });
});
