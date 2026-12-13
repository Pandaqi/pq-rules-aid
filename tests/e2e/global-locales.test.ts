import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser } from "playwright";
import { join } from "node:path";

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
  GameTree: new (host: HTMLElement, options: { text: string; locale: string }) => unknown;
};

test("the script build starts in English and takes one language script", { timeout: 30_000 }, async () => {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><div id="tree"></div>');
  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.global.js") });

  const before = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.LOCALES,
  );
  expect(before).toEqual(["en"]);

  await page.addScriptTag({ path: join(ROOT, "dist/pq-gametrees.de.global.js") });
  const after = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.LOCALES,
  );
  expect(after).toContain("de");
  const name = await page.evaluate(
    () => (window as unknown as { PQ_GAMETREES: Api }).PQ_GAMETREES.getMessages("de").name,
  );
  expect(name).toBe("Deutsch");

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
  await page.close();
});
