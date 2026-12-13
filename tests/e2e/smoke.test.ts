import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser } from "playwright";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const pkg = (await Bun.file(join(ROOT, "package.json")).json()) as { version: string };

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

test("the blank example loads the global bundle without errors", async () => {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto(`http://127.0.0.1:${server.port}/examples/blank.html`);
  await page.waitForFunction(() =>
    document.getElementById("status")?.textContent?.startsWith("Loaded pq-gametrees"),
  );

  expect(await page.locator("#status").textContent()).toContain(
    `Loaded pq-gametrees ${pkg.version}.`,
  );
  expect(await page.locator("#parse").textContent()).toContain(
    "Parsed 3 nodes, 2 edges, 0 diagnostics.",
  );
  expect(problems).toEqual([]);
  await page.close();
});

test("the renderer page switches, prints and exports without errors", async () => {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto(`http://127.0.0.1:${server.port}/examples/render.html`);
  await page.waitForFunction(() => document.querySelectorAll(".pq-node").length > 5);
  expect(await page.locator(".pq-node").count()).toBe(11);
  expect(await page.locator(".pq-edge").count()).toBe(13);

  await page.selectOption("#theme", "neutral");
  await page.waitForTimeout(150);
  const fit = await page.evaluate(() => {
    const node = document.querySelector('.pq-node[data-node-id="turn"]');
    const text = node?.querySelector(".pq-node-text") as SVGGraphicsElement | null;
    const shape = node?.querySelector(".pq-node-shape") as SVGGraphicsElement | null;
    if (!text || !shape) return null;
    return { text: text.getBBox().width, box: shape.getBBox().width };
  });
  expect(fit).not.toBeNull();
  expect(fit!.text).toBeLessThanOrEqual(fit!.box - 20);

  await page.selectOption("#direction", "right");
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.direction === "right");
  expect(await page.locator("#tree").getAttribute("data-theme")).toBe("neutral");

  await page.selectOption("#fixture", "trees/grouped.gametree");
  await page.waitForFunction(() => document.querySelectorAll(".pq-node").length === 7);
  expect(await page.locator(".pq-group").count()).toBe(2);

  await page.evaluate(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    (window as unknown as { print: () => void }).print = () => {
      (window as unknown as { __printed: number }).__printed++;
    };
  });
  await page.click("#print");
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  expect(await page.locator("#app").getAttribute("class")).toContain("pq-printing");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  expect(await page.locator("#app").getAttribute("class")).not.toContain("pq-printing");

  const [svgDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#export-svg"),
  ]);
  expect(svgDownload.suggestedFilename()).toBe("grouped-turn.svg");

  const [pngDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#export-png"),
  ]);
  expect(pngDownload.suggestedFilename()).toBe("grouped-turn.png");

  await page.setViewportSize({ width: 420, height: 900 });
  await page.waitForFunction(() => document.getElementById("tree")?.hasAttribute("data-narrow"));
  const narrow = await page.evaluate(() => {
    const tree = document.getElementById("tree")!;
    return {
      narrow: tree.hasAttribute("data-narrow"),
      font: getComputedStyle(tree).getPropertyValue("--pq-tree-font-size").trim(),
    };
  });
  expect(narrow.narrow).toBe(true);
  expect(narrow.font).toBe("14px");

  expect(problems).toEqual([]);
  await page.close();
});

test("the parser page reports no problems for the sample tree", async () => {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.port}/examples/parse.html`);
  await page.waitForFunction(() => !!document.getElementById("summary")?.textContent?.includes("nodes"));

  expect(await page.locator("#summary").textContent()).toBe(
    "11 nodes · 14 edges · outline · 0 error(s) · 0 warning(s)",
  );
  expect(await page.locator("#diagnostics").textContent()).toContain("No problems found.");
  await page.close();
});
