import { afterAll, beforeAll, expect, test } from "bun:test";
import { AXE, collectProblems, createInteractionHarness } from "./interaction-harness";

const harness = createInteractionHarness();
beforeAll(() => harness.start());
afterAll(() => harness.stop());

test("the custom element fetches, takes inline text and reports a missing source", { timeout: 20000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 900, height: 800 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/blank.html"));
  await page.waitForFunction(
    () => !!(window as unknown as { PQ_RULES_AID?: unknown }).PQ_RULES_AID,
  );

  await page.evaluate(() => {
    const tree = document.createElement("pq-rules-aid");
    tree.id = "fetched";
    tree.setAttribute("src", "/tests/fixtures/trees/simple-turn.ruletree");
    tree.setAttribute("height", "320px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#fetched .pq-node").length === 3);
  expect(await page.locator("#fetched .pq-tree-svg").count()).toBe(1);
  expect(await page.locator("#fetched").getAttribute("data-mounted")).toBe("");

  await page.evaluate(() => {
    const tree = document.createElement("pq-rules-aid");
    tree.id = "inline";
    const source = document.createElement("script");
    source.type = "text/plain";
    source.textContent = "Start\n  Next";
    tree.append(source);
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#inline .pq-node").length === 2);

  await page.evaluate(() => {
    const tree = document.createElement("pq-rules-aid");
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
    const tree = document.createElement("pq-rules-aid");
    tree.id = "async-walk";
    tree.setAttribute("src", "/tests/fixtures/trees/simple-turn.ruletree");
    tree.setAttribute("mode", "walk");
    tree.setAttribute("height", "320px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => document.querySelectorAll("#async-walk .pq-node").length === 3);
  expect(await page.locator("#async-walk .pq-walk").isVisible()).toBe(true);
  expect(await page.locator("#async-walk .pq-walk-title").textContent()).toBe("Begin");

  await page.evaluate(() => {
    const api = (window as unknown as { PQ_RULES_AID: { mountAll: () => unknown } }).PQ_RULES_AID;
    api.mountAll();
  });
  expect(await page.locator("#fetched .pq-node").count()).toBe(3);

  await page.evaluate(() => {
    const tree = document.createElement("pq-rules-aid");
    tree.id = "missing";
    tree.setAttribute("src", "/missing.ruletree");
    tree.setAttribute("height", "240px");
    document.body.append(tree);
  });
  await page.waitForFunction(() => {
    const box = document.querySelector("#missing .pq-status");
    return !!box && !box.hasAttribute("hidden");
  });
  expect(await page.locator("#missing .pq-status").textContent()).toContain("/missing.ruletree");
  expect(problems.filter((problem) => !problem.includes("Failed to load resource"))).toEqual([]);
  await page.close();
});

test("motion settings override the system preference", { timeout: 20000 }, async () => {
  const page = await harness.newPage({
    viewport: { width: 1100, height: 900 },
    reducedMotion: "reduce",
  });
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');
  await page.locator('[data-action="more"]').click();
  await page.locator('[data-action="settings"]').click();
  await page.locator(".pq-settings-more summary").click();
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

  const auto = await harness.newPage({ viewport: { width: 1100, height: 900 } });
  await auto.goto(harness.url("/examples/basic.html"));
  await auto.waitForSelector(".pq-node");
  expect(await auto.locator("pq-rules-aid").getAttribute("data-motion")).toBe("full");
  await auto.emulateMedia({ reducedMotion: "reduce" });
  await auto.waitForFunction(
    () => document.querySelector("pq-rules-aid")?.getAttribute("data-motion") === "reduced",
  );
  expect(await auto.locator("pq-rules-aid").getAttribute("data-motion")).toBe("reduced");
  await auto.close();
  await page.close();
});

test("async rulebook trees bind and apply the hash after loading", { timeout: 20000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 1280, height: 1000 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/rulebook.html"));
  await page.waitForFunction(() => document.querySelectorAll(".pq-tree-svg").length === 3);

  await page.evaluate(async () => {
    window.location.hash = "gameplay";
    const api = (window as unknown as { PQRulebook: { active: { node: HTMLElement } } }).PQRulebook
      .active;
    const host = document.createElement("pq-rules-aid");
    host.id = "async-rule";
    host.setAttribute("src", "/tests/fixtures/trees/rulebook-bind.ruletree");
    host.setAttribute("height", "300px");
    api.node.querySelector(".rulebook-main")?.append(host);
    const path = "/dist/entries/rulebook.js";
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
  const page = await harness.newPage({ viewport: { width: 1280, height: 1000 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/rulebook.html"));
  await page.waitForFunction(() => document.querySelectorAll(".pq-tree-svg").length === 3);

  await page.locator('.rulebook-main pq-rules-aid .pq-node[data-node-id="seven"]').click();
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
  const page = await harness.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(harness.url("/examples/basic.html"));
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
