import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;

beforeAll(async () => {
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const file = Bun.file(join(ROOT, pathname));
      if (!(await file.exists())) return new Response("Not found", { status: 404 });
      return new Response(file);
    },
  });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
});

function url(path: string): string {
  return `http://127.0.0.1:${server.port}${path}`;
}

function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

test("read mode traces a path, the detail card, and the list view", { timeout: 15000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('.pq-node[data-node-id="seven"]').click();
  expect(await page.locator('.pq-node[data-node-id="seven"]').getAttribute("class")).toContain(
    "is-selected",
  );
  expect(await page.locator(".pq-node.is-path").count()).toBe(3);
  expect(await page.locator(".pq-node.is-dim").count()).toBe(14);
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);
  expect(await page.locator(".pq-detail h2").textContent()).toBe("Rolled a 7?");
  expect(await page.locator(".pq-detail-path-item").allTextContents()).toEqual([
    "Your turn begins",
    "Roll the dice",
    "Rolled a 7?",
  ]);
  expect(await page.locator(".pq-outcome").first().getAttribute("aria-label")).toContain("yes");

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector(".pq-detail")?.hasAttribute("hidden"));
  expect(await page.locator(".pq-detail").isHidden()).toBe(true);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelectorAll(".pq-node.is-selected").length === 0);
  expect(await page.locator(".pq-node.is-selected").count()).toBe(0);

  await page.locator('[data-action="view-list"]').click();
  expect(await page.locator(".pq-list").getAttribute("aria-hidden")).toBe("false");
  expect(await page.locator(".pq-canvas").getAttribute("aria-hidden")).toBe("true");
  await page.locator('.pq-outline-row[data-node-id="seven"]').click();
  expect(await page.locator('.pq-outline-row[data-node-id="seven"]').getAttribute("aria-current")).toBe(
    "true",
  );
  await page.locator('[data-action="view-tree"]').click();
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.nodeId)).toBe(
    "seven",
  );

  expect(problems).toEqual([]);
  await page.close();
});

test("walk mode advances, backs up, restarts and exits", { timeout: 15000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('[data-action="play"]').click();
  expect(await page.locator(".pq-walk").isVisible()).toBe(true);
  expect(await page.locator(".pq-node.is-current").count()).toBe(1);
  expect(await page.locator(".pq-walk-choice").allTextContents()).toEqual([
    "Roll the dice",
    "Take one action",
    "End your turn",
  ]);

  await page.locator(".pq-walk-choice", { hasText: "Roll the dice" }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Roll the dice");

  // Enter on a one-choice current node advances instead of opening a card.
  await page.locator('.pq-node[data-node-id="roll"]').focus();
  await page.keyboard.press("Enter");
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Rolled a 7?");
  expect(await page.locator(".pq-walk-current .pq-kind-badge").textContent()).toBe("Decision");
  expect(await page.locator(".pq-detail").isHidden()).toBe(true);

  // A node that is not an outgoing choice must not overwrite the walk path.
  await page.locator('.pq-node[data-node-id="turn"]').click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Rolled a 7?");

  await page.getByRole("button", { name: "Back", exact: true }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Roll the dice");
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Your turn begins");
  await page.keyboard.press("Escape");
  expect(await page.locator(".pq-walk").isVisible()).toBe(true);
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Your turn begins");
  await page.getByRole("button", { name: "Exit walk", exact: true }).click();
  expect(await page.locator(".pq-walk").isHidden()).toBe(true);
  expect(await page.locator(".pq-node.is-selected").count()).toBe(1);

  expect(problems).toEqual([]);
  await page.close();
});

test("keyboard navigation, rotation, zoom and roving tabindex", { timeout: 15000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  expect(await page.locator('.pq-node[tabindex="0"]').count()).toBe(1);
  await page.locator('.pq-node[data-node-id="turn"]').focus();
  await page.keyboard.press("Enter");
  expect(await page.locator(".pq-node.is-selected").count()).toBe(1);
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);

  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  const next = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.nodeId);
  expect(next).toBeTruthy();
  expect(next).not.toBe("turn");

  const direction = await page.locator("pq-gametree").getAttribute("data-direction");
  await page.keyboard.press("r");
  expect(await page.locator("pq-gametree").getAttribute("data-direction")).not.toBe(direction);
  expect(
    await page.locator('.pq-node[data-node-id="turn"]').getAttribute("transform"),
  ).not.toContain("rotate");

  const before = await page.locator(".pq-viewport").getAttribute("transform");
  await page.locator(".pq-canvas").hover();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -160);
  await page.keyboard.up("Control");
  await page.waitForTimeout(80);
  expect(await page.locator(".pq-viewport").getAttribute("transform")).not.toBe(before);

  // Rotate after a manual zoom must fit the new layout.
  const directionBefore = await page.locator("pq-gametree").getAttribute("data-direction");
  await page.locator('[data-action="rotate"]').click();
  expect(await page.locator("pq-gametree").getAttribute("data-direction")).not.toBe(directionBefore);
  await page.waitForTimeout(80);
  const zoomAfterRotate = await page.evaluate(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: any }).tree;
    return tree?._state.zoom as number;
  });
  const fitZoom = await page.evaluate(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: any }).tree;
    const bounds = tree.layoutResult.bounds;
    const canvas = document.querySelector(".pq-canvas") as HTMLElement;
    return Math.min(canvas.clientWidth / Math.max(1, bounds.w), canvas.clientHeight / Math.max(1, bounds.h), 1);
  });
  expect(Math.abs(zoomAfterRotate - fitZoom)).toBeLessThan(0.001);

  const prevented = await page.evaluate(() => {
    const canvas = document.querySelector(".pq-canvas")!;
    const event = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
    canvas.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);

  expect(problems).toEqual([]);
  await page.close();
});

test("display settings change the layout and persist, then reset", { timeout: 20000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('[data-action="settings"]').click();
  expect(await page.locator(".pq-settings").isVisible()).toBe(true);
  await page.locator('[data-setting="fontSize"]').evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = "20";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForTimeout(250);
  expect(
    await page.locator("pq-gametree").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("20px");

  const overlaps = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".pq-node-shape")].map((shape) =>
      (shape as SVGGraphicsElement).getBoundingClientRect(),
    );
    let count = 0;
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        if (
          boxes[a].left < boxes[b].right &&
          boxes[b].left < boxes[a].right &&
          boxes[a].top < boxes[b].bottom &&
          boxes[b].top < boxes[a].bottom
        ) {
          count++;
          void a;
          void b;
        }
      }
    }
    return count;
  });
  expect(overlaps).toBe(0);

  await page.reload();
  await page.waitForSelector('.pq-node[data-node-id="turn"]');
  expect(
    await page.locator("pq-gametree").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("20px");

  await page.locator('[data-action="settings"]').click();
  await page.locator(".pq-settings-actions button").click();
  expect(
    await page.locator("pq-gametree").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("15px");

  expect(problems).toEqual([]);
  await page.close();
});

test("strict line separation is an off-by-default display setting", { timeout: 20000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector(".pq-node");
  await page.locator('[data-action="settings"]').click();
  const toggle = page.locator('[data-setting="strictSeparation"]');
  expect(await toggle.isChecked()).toBe(false);
  const before = await page.evaluate(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: { layoutResult: { bounds: { w: number } } } }).tree;
    return tree.layoutResult.bounds.w;
  });
  await toggle.check();
  await page.waitForFunction(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: { settings: { strictSeparation: boolean } } }).tree;
    return tree.settings.strictSeparation === true;
  });
  const after = await page.evaluate(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: { layoutResult: { bounds: { w: number } } } }).tree;
    return tree.layoutResult.bounds.w;
  });
  expect(after).not.toBe(before);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.waitForFunction(() => {
    const tree = (document.querySelector("pq-gametree") as unknown as { tree: { settings: { strictSeparation: boolean } } }).tree;
    return tree.settings.strictSeparation === false;
  });
  await page.close();
});

test("the detail is a panel above 520px and a sheet below it", { timeout: 15000 }, async () => {
  const wide = await browser.newPage({ viewport: { width: 600, height: 800 } });
  await wide.goto(url("/examples/basic.html"));
  await wide.waitForSelector('.pq-node[data-node-id="seven"]');
  await wide.locator('.pq-node[data-node-id="seven"]').click();
  expect(await wide.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position)).toBe(
    "static",
  );
  await wide.close();

  const narrow = await browser.newPage({ viewport: { width: 480, height: 800 } });
  await narrow.goto(url("/examples/basic.html"));
  await narrow.waitForSelector('.pq-node[data-node-id="seven"]');
  await narrow.locator('.pq-node[data-node-id="seven"]').click();
  expect(await narrow.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position)).toBe(
    "fixed",
  );
  await narrow.close();
});

test("the layout stays usable at 320px and the detail is a sheet", { timeout: 15000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
  expect(await page.locator("pq-gametree").getAttribute("data-narrow")).toBe("");
  expect(
    await page.locator(".pq-toolbar .pq-control-label").first().evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 1 || box.height > 1;
    }),
  ).toBe(false);

  await page.locator('.pq-node[data-node-id="seven"]').click();
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);
  const position = await page.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position);
  expect(position).toBe("fixed");

  expect(problems).toEqual([]);
  await page.close();
});

test("the custom element fetches, takes inline text and reports a missing source", { timeout: 20000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/blank.html"));
  await page.waitForFunction(
    () => !!(window as unknown as { PQ_GAMETREES?: unknown }).PQ_GAMETREES,
  );

  await page.evaluate(() => {
    const tree = document.createElement("pq-gametree");
    tree.id = "fetched";
    tree.setAttribute("src", "/tests/fixtures/simple-turn.gametree");
    tree.setAttribute("height", "320px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#fetched .pq-node").length === 3);
  expect(await page.locator("#fetched .pq-tree-svg").count()).toBe(1);
  expect(await page.locator("#fetched").getAttribute("data-mounted")).toBe("");

  await page.evaluate(() => {
    const tree = document.createElement("pq-gametree");
    tree.id = "inline";
    const source = document.createElement("script");
    source.type = "text/plain";
    source.textContent = "Start\n  Next";
    tree.append(source);
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#inline .pq-node").length === 2);

  await page.evaluate(() => {
    const tree = document.createElement("pq-gametree");
    tree.id = "plain";
    tree.textContent = "Plain @plain\n  [yes] Child";
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#plain .pq-node").length === 2);
  expect(await page.locator("#plain").getAttribute("data-mounted")).toBe("");
  expect(
    await page.locator("#plain").evaluate((element) => {
      const tree = (element as unknown as { tree: { startId: string } }).tree;
      return tree.startId;
    }),
  ).toBe("plain");

  await page.evaluate(() => {
    const tree = document.createElement("pq-gametree");
    tree.id = "async-walk";
    tree.setAttribute("src", "/tests/fixtures/simple-turn.gametree");
    tree.setAttribute("mode", "walk");
    tree.setAttribute("height", "320px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#async-walk .pq-node").length === 3);
  expect(await page.locator("#async-walk .pq-walk").isVisible()).toBe(true);
  expect(await page.locator("#async-walk .pq-walk-title").textContent()).toBe("Begin");

  await page.evaluate(() => {
    const api = (window as unknown as { PQ_GAMETREES: { mountAll: () => unknown } }).PQ_GAMETREES;
    api.mountAll();
  });
  expect(await page.locator("#fetched .pq-node").count()).toBe(3);

  await page.evaluate(() => {
    const tree = document.createElement("pq-gametree");
    tree.id = "missing";
    tree.setAttribute("src", "/missing.gametree");
    tree.setAttribute("height", "240px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => {
    const box = document.querySelector("#missing .pq-status");
    return !!box && !box.hasAttribute("hidden");
  });
  expect(await page.locator("#missing .pq-status").textContent()).toContain("/missing.gametree");
  expect(problems.filter((problem) => !problem.includes("Failed to load resource"))).toEqual([]);
  await page.close();
});

test("motion settings override the system preference", { timeout: 20000 }, async () => {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 900 },
    reducedMotion: "reduce",
  });
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');
  await page.locator('[data-action="settings"]').click();
  await page.locator('[data-setting="motion"]').selectOption("full");
  await page.locator('[data-action="play"]').click();
  expect(
    await page.locator(".pq-node.is-current .pq-node-shape").evaluate((element) =>
      getComputedStyle(element).animationName,
    ),
  ).toBe("pq-current");

  await page.locator('[data-setting="motion"]').selectOption("reduced");
  expect(
    await page.locator(".pq-node.is-current .pq-node-shape").evaluate((element) =>
      getComputedStyle(element).animationName,
    ),
  ).toBe("none");

  const auto = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await auto.goto(url("/examples/basic.html"));
  await auto.waitForSelector(".pq-node");
  expect(await auto.locator("pq-gametree").getAttribute("data-motion")).toBe("full");
  await auto.emulateMedia({ reducedMotion: "reduce" });
  await auto.waitForFunction(
    () => document.querySelector("pq-gametree")?.getAttribute("data-motion") === "reduced",
  );
  expect(await auto.locator("pq-gametree").getAttribute("data-motion")).toBe("reduced");
  await auto.close();
  await page.close();
});

test("async rulebook trees bind and apply the hash after loading", { timeout: 20000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/rulebook.html"));
  await page.waitForFunction(() => document.querySelectorAll(".pq-tree-svg").length === 3);

  await page.evaluate(async () => {
    window.location.hash = "gameplay";
    const api = (window as unknown as { PQRulebook: { active: { node: HTMLElement } } }).PQRulebook
      .active;
    const host = document.createElement("pq-gametree");
    host.id = "async-rule";
    host.setAttribute("src", "/tests/fixtures/rulebook-bind.gametree");
    host.setAttribute("height", "300px");
    api.node.querySelector(".rulebook-main")?.append(host);
    const path = "/dist/rulebook.js";
    const mod = (await import(path)) as {
      mountRulebookTrees: (options: { api: unknown; autoBind: boolean }) => unknown;
    };
    mod.mountRulebookTrees({ api, autoBind: true });
  });
  await page.waitForFunction(() => document.querySelectorAll("#async-rule .pq-node").length === 2);
  expect(
    await page.evaluate(() =>
      (document.querySelector("#async-rule") as unknown as { tree: { getRule(id: string): string } }).tree.getRule(
        "gameplay",
      ),
    ),
  ).toBe("gameplay");
  await page.waitForFunction(
    () => document.querySelectorAll("#async-rule .pq-node.is-rulebook-active").length > 0,
  );
  expect(problems).toEqual([]);
  await page.close();
});

test("the rulebook adapter opens sections and highlights nodes", { timeout: 20000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const problems = collectProblems(page);
  await page.goto(url("/examples/rulebook.html"));
  await page.waitForFunction(() => document.querySelectorAll(".pq-tree-svg").length === 3);

  await page.locator('.rulebook-main pq-gametree .pq-node[data-node-id="seven"]').click();
  expect(
    await page.locator('.rulebook-section-header[data-section-id="gameplay"]').getAttribute(
      "aria-expanded",
    ),
  ).toBe("true");
  expect(
    await page.locator('.rulebook-section[data-section-id="gameplay"] .rulebook-section-body').isVisible(),
  ).toBe(true);
  await page.waitForFunction(() => !!document.querySelector(".rulebook-section-header.is-rulebook-flash"));

  await page.locator('.rulebook-section-header[data-section-id="setup"]').click();
  expect(
    await page.locator('.rulebook-main .pq-node[data-node-id="setup"]').getAttribute("class"),
  ).toContain("is-rulebook-active");

  await page.locator('.rulebook-section-header[data-section-id="scoring"]').click();
  expect(await page.locator(".pq-node.is-rulebook-active").count()).toBeGreaterThanOrEqual(3);

  expect(problems).toEqual([]);
  await page.close();
});

test("axe on the demo finds no serious or critical issue", { timeout: 30000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="seven"]');
  await page.locator('.pq-node[data-node-id="seven"]').click();
  await page.addScriptTag({ path: AXE });
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { impact: string }[] }> } })
      .axe;
    const result = await axe.run();
    return result.violations
      .filter((entry) => entry.impact === "serious" || entry.impact === "critical")
      .map((entry) => entry.impact);
  });
  expect(violations).toEqual([]);
  await page.close();
});
