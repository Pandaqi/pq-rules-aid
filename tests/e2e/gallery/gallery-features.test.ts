import { afterAll, beforeAll, expect, test } from "bun:test";
import { startGallery, type Gallery } from "./gallery-harness";

let gallery: Gallery;
let cardCount = 0;

beforeAll(async () => {
  gallery = await startGallery();
  cardCount = gallery.cardCount;
}, 120_000);

afterAll(async () => {
  await gallery?.stop();
});

test("favorites filter the gallery and survive a reload", { timeout: 30_000 }, async () => {
  const page = await gallery.browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = gallery.watch(page);
  await page.goto(gallery.url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(await page.locator("#favorites-count").isVisible()).toBe(false);
  expect(
    await page.evaluate(() => {
      const bottoms = [...document.querySelectorAll<HTMLElement>(".filters > :not(.tag-filter)")]
        .map((element) => Math.round(element.getBoundingClientRect().bottom));
      return new Set(bottoms).size;
    }),
  ).toBe(1);

  const first = page.locator(".card").first();
  const slug = await first.getAttribute("data-slug");
  expect(slug).toBeTruthy();
  await first.locator(".card-favorite").click();
  expect(
    await page.locator(`.card[data-slug="${slug}"] .card-favorite`).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(await page.locator("#favorites-count").textContent()).toBe("1");

  await page.click("#filter-favorites");
  await page.waitForFunction(() => document.querySelectorAll(".card").length === 1);
  expect(await page.locator(".card").getAttribute("data-slug")).toBe(slug);
  await page.reload();
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  expect(
    await page.locator(`.card[data-slug="${slug}"] .card-favorite`).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(await page.locator(".card").count()).toBe(cardCount);

  await page.click("#filter-favorites");
  await page.waitForFunction(() => document.querySelectorAll(".card").length === 1);
  await page.click("#filter-favorites");
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);

  expect(problems).toEqual([]);
  await page.close();
});

test("a visited tree appears in the recent row until it is cleared", { timeout: 30_000 }, async () => {
  const page = await gallery.browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = gallery.watch(page);
  await page.goto(gallery.url("/catan-turn/"));
  await page.waitForSelector(".pq-node");
  await page.goto(gallery.url("/"));
  await page.waitForFunction((count) => document.querySelectorAll(".card").length === count, cardCount);
  await page.waitForSelector("#recent:not([hidden])");
  expect(await page.locator("#recent-list").textContent()).toContain("Catan");
  expect(await page.locator(".recent-item").count()).toBe(1);

  await page.click("#recent-clear");
  await page.waitForFunction(() => document.querySelector("#recent")?.hasAttribute("hidden"));
  expect(problems).toEqual([]);
  await page.close();
});

test("a game page links three related trees", { timeout: 30_000 }, async () => {
  const page = await gallery.browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = gallery.watch(page);
  await page.goto(gallery.url("/catan-turn/?lang=nl"));
  await page.waitForSelector(".pq-node");
  expect(await page.locator(".related-card").count()).toBe(3);
  expect(await page.locator("#related-title").textContent()).toBe("Meer bomen zoals deze");
  expect(await page.locator(".related-meta").first().textContent()).toContain("Spelers");
  expect(await page.locator(".related-meta").first().textContent()).toContain("Tijd");
  const first = page.locator(".related-card").first();
  expect(await first.getAttribute("href")).not.toBe("/catan-turn/");
  await first.click();
  await page.waitForSelector(".pq-node");
  expect(new URL(page.url()).pathname).not.toBe("/catan-turn/");
  expect(problems).toEqual([]);
  await page.close();
});
