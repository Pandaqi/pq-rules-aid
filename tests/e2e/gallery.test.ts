import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const DIST = join(ROOT, "dist-gallery");
const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;
let cardCount = 0;

beforeAll(async () => {
  const build = Bun.spawnSync([process.execPath, "run", "scripts/build-gallery.mjs"], {
    cwd: ROOT,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (build.exitCode !== 0) {
    throw new Error(`gallery build failed:\n${build.stdout.toString()}\n${build.stderr.toString()}`);
  }
  if (!existsSync(join(DIST, "index.html"))) throw new Error("dist-gallery/index.html is missing");
  cardCount = (JSON.parse(readFileSync(join(DIST, "manifest.json"), "utf8")) as {
    games: unknown[];
  }).games.length;

  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith("/")) pathname += "index.html";
      if (pathname === "/") pathname = "/index.html";
      const file = Bun.file(join(DIST, pathname));
      if (!(await file.exists())) return new Response("Not found", { status: 404 });
      return new Response(file);
    },
  });
  browser = await chromium.launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
});

function url(path: string): string {
  return `http://127.0.0.1:${server.port}${path}`;
}

function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("requestfailed", (request) => {
    if (request.url().startsWith(`http://127.0.0.1:${server.port}`)) {
      problems.push(`request failed: ${request.url()}`);
    }
  });
  page.on("response", (response) => {
    if (response.url().startsWith(`http://127.0.0.1:${server.port}`) && response.status() >= 400) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });
  return problems;
}

test("the home page filters and shares its state in the URL", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(await page.locator(".card").count()).toBe(cardCount);

  await page.fill("#filter-q", "catan");
  await page.waitForFunction((count) => {
    const visible = document.querySelectorAll(".card").length;
    return visible > 0 && visible < count;
  }, cardCount);
  const searched = await page.locator(".card").count();
  expect(searched).toBeLessThan(cardCount);
  expect(await page.locator(".card-title").first().textContent()).toContain("Catan");
  expect(new URL(page.url()).searchParams.get("q")).toBe("catan");

  await page.click("#filter-clear");
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);

  await page.selectOption("#filter-players", "5+");
  await page.waitForFunction((count) => document.querySelectorAll(".card").length < count, cardCount);
  expect(await page.locator(".card").count()).toBeGreaterThan(0);
  expect(new URL(page.url()).searchParams.get("players")).toBe("5+");

  await page.click("#filter-clear");
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(new URL(page.url()).searchParams.has("q")).toBe(false);

  await page.fill("#filter-q", "zzzz-nothing");
  await page.waitForFunction(() => !document.querySelector("#gallery-empty")?.hasAttribute("hidden"));
  expect(await page.locator(".card").count()).toBe(0);
  await page.click("#empty-clear");
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);

  expect(problems).toEqual([]);
  await page.close();
});

test("a card opens its game page and the tree actions work", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/catan-turn/"));
  await page.waitForSelector(".pq-node");
  const briefCount = await page.locator(".pq-node").count();
  expect(briefCount).toBeGreaterThan(1);
  expect(await page.locator("h1").first().textContent()).toContain("Catan");

  await page.click("#detail-tree");
  await page.waitForFunction(
    (count) => document.querySelectorAll(".pq-node").length > count,
    briefCount,
  );

  await page.click(".source-block summary");
  const source = await page.locator("#pq-source-text").textContent();
  expect(source).toContain("---");
  expect(source).toContain("What do you want to do first?");

  await page.evaluate(() => {
    window.print = () => undefined;
  });
  await page.click("#print-tree");
  expect(await page.locator("#pq-game").getAttribute("class")).toContain("pq-printing");

  await page.click("#play-tree");
  await page.waitForSelector("#pq-game .pq-walk:not([hidden])");
  const first = await page.locator("#pq-game .pq-walk-title").textContent();
  expect(first?.length).toBeGreaterThan(0);
  await page.locator("#pq-game .pq-walk-choice").first().click();
  await page.waitForFunction(
    (previous) => document.querySelector("#pq-game .pq-walk-title")?.textContent !== previous,
    first,
  );

  await page.click("#edit-tree");
  await page.waitForFunction(() => document.body.classList.contains("is-editing"));
  await page.waitForSelector("#pq-game .pq-editor:not([hidden])");
  expect(await page.locator("#edit-tree").textContent()).toBe("Done");
  const field = page.locator('#pq-game [data-field="text"]');
  await field.fill("A gallery edit");
  await field.blur();
  await page.waitForFunction(() =>
    document.querySelector("#pq-game .pq-node-text")?.textContent?.includes("A gallery edit"),
  );
  await page.click("#edit-tree");
  await page.waitForFunction(() => !document.body.classList.contains("is-editing"));

  expect(problems).toEqual([]);
  await page.close();
});

test("clicking a line inspects the link in read mode", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/catan-turn/"));
  await page.waitForSelector(".pq-edge-hit", { state: "attached" });
  // The web font loads after the first draw and re-fits the tree. Measure the
  // line only after that, or the click can land where the old line was.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(80);
  // A real mouse click: a synthetic event skips pointer capture and pan.
  const point = await page.evaluate(() => {
    for (const hit of document.querySelectorAll<SVGPathElement>("#pq-game .pq-edge-hit")) {
      const length = hit.getTotalLength();
      for (let t = 0.2; t <= 0.8; t += 0.1) {
        const local = hit.getPointAtLength(length * t);
        const matrix = hit.getScreenCTM();
        if (!matrix) continue;
        const x = local.x * matrix.a + local.y * matrix.c + matrix.e;
        const y = local.x * matrix.b + local.y * matrix.d + matrix.f;
        if (document.elementFromPoint(x, y) === hit) return { x, y };
      }
    }
    return null;
  });
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await page.waitForFunction(
    () => document.querySelectorAll("#pq-game .pq-edge.is-inspected").length === 1,
  );
  const note = await page.locator("#pq-game .pq-status").textContent();
  expect(note).toContain("→");
  expect(await page.locator("#pq-game .pq-edge.is-inspected").count()).toBe(1);
  expect(problems).toEqual([]);
  await page.close();
});

test("the hero tree stays inside its preview on a phone", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const problems = watch(page);
  await page.goto(url("/"));
  await page.waitForSelector("#pq-hero .pq-node");
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 740 });
    await page.waitForTimeout(350);
    const clipped = await page.evaluate(() => {
      const host = document.querySelector("#pq-hero");
      const canvas = host?.querySelector(".pq-canvas");
      if (!host || !canvas) return ["missing"];
      const box = canvas.getBoundingClientRect();
      return [...host.querySelectorAll(".pq-node")]
        .map((node) => node.getBoundingClientRect())
        .filter((rect) => rect.left < box.left - 1 || rect.right > box.right + 1)
        .map((rect) => rect.left);
    });
    expect(clipped).toEqual([]);
  }
  expect(problems).toEqual([]);
  await page.close();
});

test("a wide short tree opens as a list on a phone", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const problems = watch(page);
  await page.goto(url("/wingspan-turn/"));
  await page.waitForSelector(".pq-node", { state: "attached" });
  await page.waitForFunction(() =>
    document.querySelector("#pq-game")?.getAttribute("data-view") === "list",
  );
  expect(await page.locator("#pq-game").getAttribute("data-view")).toBe("list");
  expect(await page.locator(".pq-outline").isVisible()).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(problems).toEqual([]);
  await page.close();
});

test("the page fits a 360 px screen", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  const problems = watch(page);
  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  const home = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(home.scroll).toBeLessThanOrEqual(home.client + 1);

  await page.goto(url("/ticket-to-ride-turn/"));
  await page.waitForSelector(".pq-node", { state: "attached" });
  const game = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(game.scroll).toBeLessThanOrEqual(game.client + 1);
  expect(problems).toEqual([]);
  await page.close();
});

test("the dark mode toggle flips the shell and the tree and survives a reload", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);

  const before = await page.getAttribute("html", "data-display-mode");
  const target = before === "dark" ? "light" : "dark";
  await page.selectOption("#theme-toggle", target);
  const after = await page.getAttribute("html", "data-display-mode");
  expect(after).toBe(target);

  const stored = await page.evaluate(() => localStorage.getItem("pq-gallery:display"));
  expect(stored).toBe(after);

  await page.reload();
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(await page.getAttribute("html", "data-display-mode")).toBe(after);

  const treeBackground = await page.evaluate(() => {
    const host = document.querySelector("#pq-hero");
    return host ? getComputedStyle(host.closest(".hero") ?? document.body).backgroundColor : "";
  });
  expect(treeBackground.length).toBeGreaterThan(0);

  expect(problems).toEqual([]);
  await page.close();
});

test("the language switch loads one language and survives a reload", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/catan-turn/"));
  await page.waitForSelector(".pq-node");

  await page.locator("#pq-game .pq-node").nth(1).click();
  await page.waitForTimeout(150);
  const viewBefore = await page.evaluate(() => ({
    selected: document.querySelectorAll("#pq-game .pq-node.is-selected").length,
    transform: document.querySelector("#pq-game .pq-viewport")?.getAttribute("transform"),
    detailOpen: !document.querySelector("#pq-game .pq-detail")?.hasAttribute("hidden"),
  }));

  await page.selectOption("#lang-toggle", "de");
  await page.waitForFunction(() => document.documentElement.lang === "de");
  expect(new URL(page.url()).searchParams.get("lang")).toBe("de");
  await page.waitForFunction(() =>
    document.querySelector("#pq-game .pq-node-text")?.textContent?.includes("Was möchtest du"),
  );
  expect(await page.locator("#print-tree").textContent()).toContain("Drucken");
  expect(await page.locator("#pq-tree-lang-note").getAttribute("hidden")).not.toBeNull();
  expect(
    await page.evaluate(() => ({
      selected: document.querySelectorAll("#pq-game .pq-node.is-selected").length,
      transform: document.querySelector("#pq-game .pq-viewport")?.getAttribute("transform"),
      detailOpen: !document.querySelector("#pq-game .pq-detail")?.hasAttribute("hidden"),
    })),
  ).toEqual(viewBefore);

  await page.reload();
  await page.waitForSelector(".pq-node");
  await page.waitForFunction(() => document.documentElement.lang === "de");
  await page.waitForFunction(() =>
    document.querySelector("#pq-game .pq-node-text")?.textContent?.includes("Was möchtest du"),
  );

  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  const titles = await page.locator(".card-title").allTextContents();
  expect(titles.some((text) => text.includes("Catan"))).toBe(true);

  expect(problems).toEqual([]);
  await page.close();
});

test("tag chips filter the gallery and the random button opens a tree", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  await page.waitForSelector(".tag-chip");
  const initial = await page.locator(".tag-chip").count();
  expect(initial).toBe(14);
  await page.locator(".tag-more").click();
  await page.waitForFunction(
    (count) => document.querySelectorAll(".tag-chip").length > count,
    initial,
  );
  expect(await page.locator(".tag-more").getAttribute("aria-expanded")).toBe("true");

  const first = page.locator(".tag-chip").first();
  const tag = await first.getAttribute("data-tag");
  expect(tag).toBeTruthy();
  await first.click();
  await page.waitForFunction(
    (count) => document.querySelectorAll(".card").length < count,
    cardCount,
  );
  expect(await first.getAttribute("aria-pressed")).toBe("true");
  expect(page.url()).toContain(`tags=${encodeURIComponent(tag!)}`);

  await first.click();
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(page.url()).not.toContain("tags=");

  await page.click("#random-tree");
  await page.waitForURL((next) => next.pathname !== "/");
  await page.waitForSelector(".pq-node");
  expect(problems).toEqual([]);
  await page.close();
});

test("a step link opens the step, updates the URL and offers a link copy", { timeout: 30_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(url("/")).origin,
  });
  await page.goto(url("/catan-turn/?step=build"));
  await page.waitForSelector('.pq-node[data-node-id="build"]');
  await page.waitForTimeout(300);

  expect(await page.locator(".pq-detail").isVisible()).toBe(true);
  expect(await page.locator('.pq-node.is-selected[data-node-id="build"]').count()).toBe(1);
  expect(page.url()).toContain("step=build");
  expect(await page.locator(".pq-detail .pq-icon-button[aria-label*='Copy']").count()).toBe(1);
  // The short view hides this step, so opening it expands the full tree.
  expect(await page.locator("#detail-tree").textContent()).toContain("Show the short tree");

  await page.locator(".pq-detail .pq-icon-button[aria-label*='Copy']").click();
  await page.waitForSelector(".pq-detail-copied:not([hidden])");
  expect(await page.locator(".pq-detail-copied").textContent()).toBe("Link copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("step=build");
  expect(
    await page.evaluate(() => {
      const status = document.querySelector(".pq-detail-copied")?.getBoundingClientRect();
      const card = document.querySelector(".pq-detail")?.getBoundingClientRect();
      if (!status || !card) return false;
      return status.top >= card.top && status.bottom <= card.bottom;
    }),
  ).toBe(true);

  await page.locator('.pq-node[data-node-id="trade"]').click();
  await page.waitForFunction(() => location.search.includes("step=trade"));
  expect(page.url()).toContain("step=trade");
  expect(problems).toEqual([]);
  await page.close();
});

test("axe finds no serious or critical problems on the index and a game page", { timeout: 60_000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = watch(page);
  const results: { id: string; impact: string | null }[] = [];

  const run = async (target: string): Promise<void> => {
    await page.addScriptTag({ path: AXE });
    const violations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (root: Document) => Promise<{ violations: { id: string; impact: string | null }[] }> } }).axe;
      const report = await axe.run(document);
      return report.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
      }));
    });
    for (const violation of violations) {
      if (violation.impact === "serious" || violation.impact === "critical") {
        results.push({ ...violation, id: `${target}:${violation.id}` });
      }
    }
  };

  await page.goto(url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  await page.waitForTimeout(400);
  await run("home");

  await page.goto(url("/catan-turn/"));
  await page.waitForSelector(".pq-node");
  await run("game");

  await page.selectOption("#theme-toggle", "dark");
  await page.waitForTimeout(250);
  await run("game-dark");

  expect(results).toEqual([]);
  expect(problems).toEqual([]);
  await page.close();
});
