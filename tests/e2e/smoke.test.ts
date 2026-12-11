import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser } from "playwright";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");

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

  expect(await page.locator("#status").textContent()).toContain("Loaded pq-gametrees 0.1.0.");
  expect(await page.locator("#parse").textContent()).toContain(
    "Parsed 3 nodes, 2 edges, 0 diagnostics.",
  );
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
