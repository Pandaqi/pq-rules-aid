import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const HOST = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/dist/style.css">
<div id="tree" style="height:600px"></div>
<script type="module">
import { RulesAid } from "/dist/entries/index.js";
const query = new URLSearchParams(location.search);
const theme = query.get("theme");
document.documentElement.dataset.displayMode = query.get("mode") ?? "light";
if (query.get("mode") === "contrast") document.body.className = "display-mode-contrast";
window.tree = new RulesAid(document.querySelector("#tree"), {
  persist: false,
  theme: theme ? "/tests/travel/" + theme + "/" + theme + ".theme" : undefined,
  text: "What now? @turn\\n  Roll\\n    Move @move\\n  Pass\\n    Done @done",
});
</script>`;

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;

beforeAll(async () => {
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      if (pathname === "/host") return new Response(HOST, { headers: { "content-type": "text/html" } });
      const file = Bun.file(join(ROOT, pathname));
      if (!(await file.exists())) return new Response("", { status: pathname.endsWith(".theme") ? 404 : 204 });
      return new Response(file);
    },
  });
  browser = await chromium.launch({ executablePath: process.env.PQ_BROWSER });
});

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
});

function measure(page: Page) {
  return page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgb = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const light = (value: number[]) => {
      const [r, g, b] = value.slice(0, 3).map((one) => {
        const part = one / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const tree = document.querySelector<HTMLElement>("#tree")!;
    const surfaceValue = getComputedStyle(tree).backgroundColor;
    const surface = rgb(surfaceValue)[3] ? rgb(surfaceValue) : [255, 255, 255, 255];
    const ratio = (a: number[], b: number[]) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const solid = (value: string) => (value === "none" || rgb(value)[3] === 0 ? surface : rgb(value));
    const style = (node: Element) => getComputedStyle(node);
    const text = [...tree.querySelectorAll(".pq-node")].map((node) =>
      ratio(solid(style(node.querySelector(".pq-node-text")!).fill), solid(style(node.querySelector(".pq-node-shape")!).fill)),
    );
    const borders = [...tree.querySelectorAll(".pq-node-shape, .pq-edge-path")].map((node) => ratio(solid(style(node).stroke), surface));
    const labels = [...tree.querySelectorAll(".pq-edge-label")].map((node) =>
      ratio(solid(style(node.querySelector("text")!).fill), solid(style(node.querySelector("rect")!).fill)),
    );
    const bar = style(tree.querySelector(".pq-toolbar button")!);
    return {
      text: Math.min(...text, ...labels, ratio(solid(bar.color), solid(bar.backgroundColor))),
      borders: Math.min(...borders),
      surface: surface.slice(0, 3).join(),
      font: style(tree).fontFamily,
    };
  });
}

async function open(query: string, media: "screen" | "print" = "screen") {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto(`http://127.0.0.1:${server.port}/host?${query}`);
  await page.waitForSelector("#tree[data-themed] .pq-node");
  await page.emulateMedia({ media, reducedMotion: "reduce" });
  await page.waitForTimeout(400);
  const found = await measure(page);
  await page.close();
  return { ...found, problems };
}

for (const theme of ["", "ravenwood", "vincent"]) {
  for (const [mode, media] of [["light", "screen"], ["dark", "screen"], ["contrast", "screen"], ["light", "print"]] as const) {
    test(`${theme || "neutral"} stays readable: ${media === "print" ? "print" : mode}`, async () => {
      const found = await open(`theme=${theme}&mode=${mode}`, media);
      expect(found.problems).toEqual([]);
      expect(found.text).toBeGreaterThanOrEqual(mode === "contrast" ? 7 : 4.5);
      expect(found.borders).toBeGreaterThanOrEqual(2.9);
      if (media === "print") expect(found.surface).toBe("255,255,255");
      if (theme === "ravenwood") expect(found.font).toContain("EB Garamond");
      if (theme === "") expect(found.font).toContain("Figtree");
    });
  }
}
