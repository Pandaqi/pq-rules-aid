import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";

const ROOT = join(import.meta.dir, "../..");

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

type Api = {
  LOCALES: string[];
  getMessages: (locale: string) => { name: string };
  GameTree: new (host: HTMLElement, options: { text: string; locale?: string }) => unknown;
};

test("the code bundle has no language until a language script registers one", { timeout: 30_000 }, async () => {
  const code = readFileSync(join(ROOT, "dist/pq-gametrees.global.js"), "utf8");
  expect(code).not.toContain("Tree controls");
  expect(code).not.toContain("Anzeigeeinstellungen");

  const page = await browser.newPage();
  await page.setContent('<!doctype html><div id="tree"></div>');
  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.global.js") });

  const before = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.LOCALES,
  );
  expect(before).toEqual([]);

  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.en.global.js") });
  const afterEnglish = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.LOCALES,
  );
  expect(afterEnglish).toEqual(["en"]);
  const englishName = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.getMessages("en").name,
  );
  expect(englishName).toBe("English");

  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.de.global.js") });
  const afterGerman = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.LOCALES,
  );
  expect(afterGerman).toContain("de");
  const germanName = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.getMessages("de").name,
  );
  expect(germanName).toBe("Deutsch");

  await page.evaluate(() => {
    const api = (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES;
    new api.GameTree(document.querySelector("#tree") as HTMLElement, {
      text: "Start @start\n  Next @next\n",
      locale: "de",
    });
  });
  await page.waitForFunction(
    () => document.querySelector(".pq-settings-title")?.textContent === "Anzeigeeinstellungen",
  );
  const options = await page.evaluate(
    () => document.querySelectorAll("#tree .pq-settings select[data-setting='locale'] option").length,
  );
  expect(options).toBeGreaterThanOrEqual(2);
  await page.close();
});

test("a tree waits for a late language script and refreshes when it arrives", { timeout: 30_000 }, async () => {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><div id="tree"></div>');
  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.global.js") });
  await page.evaluate(() => {
    const api = (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES;
    new api.GameTree(document.querySelector("#tree") as HTMLElement, {
      text: "Start @start\n  Next @next\n",
    });
  });
  // No table exists yet. The page must stay responsive instead of retrying.
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.querySelectorAll(".pq-node").length)).toBe(2);

  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.en.global.js") });
  await page.waitForFunction(
    () => document.querySelector(".pq-toolbar")?.getAttribute("aria-label") === "Tree controls",
  );
  await page.close();
});

test("an empty code bundle falls back to the only registered language", { timeout: 30_000 }, async () => {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><div id="tree"></div>');
  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.global.js") });
  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.de.global.js") });
  await page.evaluate(() => {
    const api = (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES;
    new api.GameTree(document.querySelector("#tree") as HTMLElement, {
      text: "Start @start\n  Next @next\n",
    });
  });
  await page.waitForFunction(
    () => document.querySelector(".pq-settings-title")?.textContent === "Anzeigeeinstellungen",
  );
  expect(await page.getAttribute("#tree", "lang")).toBe("de");
  await page.close();
});
