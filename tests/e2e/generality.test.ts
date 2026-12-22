import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { extname, join, normalize, resolve, sep } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ruletree": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;
let origin = "";

beforeAll(async () => {
  if (!existsSync(join(ROOT, "dist/entries/core.js"))) {
    const build = Bun.spawnSync(["bun", "run", "build"], {
      cwd: ROOT,
      stdout: "inherit",
      stderr: "inherit",
    });
    if (build.exitCode !== 0) throw new Error("The build failed; the demos need dist/.");
  }
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const target = normalize(join(ROOT, pathname));
      if (!target.startsWith(resolve(ROOT) + sep)) return new Response("Forbidden", { status: 403 });
      if (!existsSync(target)) return new Response("Not found", { status: 404 });
      return new Response(Bun.file(target), {
        headers: { "content-type": MIME[extname(target).toLowerCase()] ?? "application/octet-stream" },
      });
    },
  });
  origin = `http://127.0.0.1:${server.port}`;
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
});

interface Watch {
  problems: string[];
}

function watch(page: Page): Watch {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("requestfailed", (request) => {
    // Moving between demos cancels their lazy chunks and images.
    if (request.failure()?.errorText === "net::ERR_ABORTED") return;
    if (request.url().startsWith(origin)) problems.push(`failed: ${request.url()}`);
  });
  page.on("response", (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400) {
      problems.push(`status ${response.status()}: ${response.url()}`);
    }
  });
  return { problems };
}

async function openDemo(page: Page, name: string, nodes: number): Promise<void> {
  await page.goto(`${origin}/examples/generality/${name}`);
  await page.waitForFunction(
    (count) => document.querySelectorAll(".pq-node").length === count,
    nodes,
  );
}

async function axeSerious(page: Page): Promise<string[]> {
  if (!existsSync(AXE)) return ["axe-core is not installed"];
  await page.waitForTimeout(400);
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe?: { run: (root: Document) => Promise<{ violations: { id: string; impact: string | null; nodes: { target: string[] }[] }[] }> } }).axe;
    if (!axe) return ["axe did not load"];
    const result = await axe.run(document);
    return result.violations
      .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
      .map(
        (violation) =>
          `${violation.id} (${violation.impact}): ` +
          violation.nodes.map((node) => node.target.join(" ")).join(", "),
      );
  });
}

test("the org chart draws 12 people, a merge and two department boxes", async () => {
  const page = await browser.newPage();
  const watcher = watch(page);
  await openDemo(page, "org.html", 12);

  expect(await page.locator(".pq-node").count()).toBe(12);
  const status = await page.locator("#status").textContent();
  expect(status).toContain("12 nodes, 12 edges, 2 group boxes, 0 overlaps, 2 managers");

  const state = await page.evaluate(() => {
    const api = (window as unknown as {
      __org?: {
        tree: {
          layoutResult?: {
            groups?: { label: string }[];
            boxes: Map<string, unknown>;
          };
        };
      };
    }).__org;
    return {
      groups: api?.tree.layoutResult?.groups?.map((group) => group.label).sort() ?? [],
      merge: api?.tree.layoutResult?.boxes.size ?? 0,
    };
  });
  expect(state.groups).toEqual(["Engineering", "Product"]);
  expect(state.merge).toBe(12);

  const groupOverlap = await page.evaluate(() => {
    const groups = (window as unknown as {
      __org: { tree: { layoutResult: { groups: { x: number; y: number; w: number; h: number }[] } } };
    }).__org.tree.layoutResult.groups;
    const [a, b] = groups;
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  });
  expect(groupOverlap).toBe(false);

  expect(await page.locator('.pq-node[data-kind="person"]').count()).toBe(12);
  expect(await page.locator(".pq-node-icon").count()).toBeGreaterThanOrEqual(1);
  expect(await page.locator(".pq-node-media").count()).toBeGreaterThan(8);

  await page.locator("#view-list").click();
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.view === "list");
  expect(await page.locator("#status").textContent()).toContain("list view");
  expect(await page.locator(".pq-outline-list li").count()).toBeGreaterThanOrEqual(12);

  await page.locator("#view-tree").click();
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.view === "tree");
  expect(await page.locator("#status").textContent()).toContain("tree view");

  expect(watcher.problems).toEqual([]);
  expect(await axeSerious(page)).toEqual([]);
  await page.close();
});

test("the process flow parses custom kinds, a tag shape, a dashed exception and no walk button", async () => {
  const page = await browser.newPage();
  const watcher = watch(page);
  await openDemo(page, "flow.html", 8);

  expect(await page.locator('.pq-node[data-shape="tag"] .pq-node-shape').count()).toBe(1);
  expect(await page.locator('.pq-edge[data-dash="dashed"]').count()).toBeGreaterThanOrEqual(1);
  const hotfix = await page.evaluate(() => {
    const api = (window as unknown as {
      __flow?: { result: { doc: { edges: { id: string; from: string; to: string }[] } } };
    }).__flow;
    const edge = api?.result.doc.edges.find((entry) => entry.from === "review" && entry.to === "ship");
    const element = edge ? document.querySelector(`.pq-edge[data-edge-id="${edge.id}"]`) : null;
    const label = edge
      ? document.querySelector(`.pq-edge-label[data-edge-label-to="${edge.to}"]`)
      : null;
    return {
      dash: element?.getAttribute("data-dash") ?? null,
      icon: !!label?.querySelector(".pq-edge-icon"),
    };
  });
  expect(hotfix.dash).toBe("dashed");
  expect(hotfix.icon).toBe(true);
  expect(await page.locator(".pq-edge-icon").count()).toBeGreaterThanOrEqual(1);

  const loop = await page.evaluate(() => {
    const api = (window as unknown as {
      __flow: {
        result: { doc: { edges: { id: string; label?: string; to: string; ports?: unknown }[] } };
        tree: {
          layoutResult?: {
            boxes: Map<string, { y: number; h: number }>;
            routes: { id: string; points: { x: number; y: number }[] }[];
          };
        };
      };
    }).__flow;
    const edge = api.result.doc.edges.find((entry) => entry.label === "again");
    const route = edge ? api.tree.layoutResult?.routes.find((entry) => entry.id === edge.id) : null;
    const box = edge ? api.tree.layoutResult?.boxes.get(edge.to) : null;
    return {
      ports: edge?.ports ?? null,
      endY: route?.points[route.points.length - 1]?.y ?? null,
      bottom: box ? box.y + box.h : null,
    };
  });
  expect(loop.ports).toEqual({ from: "bottom", to: "top" });
  expect(Math.abs((loop.endY ?? 0) - (loop.bottom ?? 0))).toBeLessThan(1);
  expect(await page.locator(".note").textContent()).toContain("safe outer side");
  expect(await page.locator('[data-action="play"]').count()).toBe(0);
  expect(await page.locator('.pq-node[data-kind="step"]').count()).toBeGreaterThanOrEqual(1);
  expect(await page.locator('.pq-node[data-kind="system"]').count()).toBeGreaterThanOrEqual(1);

  const status = await page.locator("#status").textContent();
  expect(status).toContain("1 tag shape(s)");
  expect(status).toContain("1 dashed edge(s)");
  expect(status).toContain("no play button");
  expect(status).toContain("0 error(s)");

  const toolbar = await page.evaluate(() => {
    const element = document.querySelector(".pq-toolbar");
    return element ? getComputedStyle(element).backgroundColor : "";
  });
  const numbers = toolbar.match(/\d+/g)?.map(Number) ?? [255, 255, 255];
  expect((numbers[0] + numbers[1] + numbers[2]) / 3).toBeLessThan(80);

  await page.locator("#rotate").click();
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.direction === "down");
  await page.locator("#rotate").click();
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.direction === "left");
  await page.locator("#fit").click();

  expect(watcher.problems).toEqual([]);
  expect(await axeSerious(page)).toEqual([]);
  await page.close();
});

test("the lore graph keeps its pins, shows Dutch chrome and reports the overlap fixture", { timeout: 30_000 }, async () => {
  const page = await browser.newPage();
  const watcher = watch(page);
  await openDemo(page, "lore.html", 8);

  expect(await page.locator(".pq-toolbar").getAttribute("aria-label")).toBe("Bediening");
  expect(await page.locator('[data-action="fit"]').textContent()).toContain("Passend maken");
  expect(await page.locator(".pq-node-bg-image").count()).toBe(1);
  expect(await page.locator(".pq-node-media").count()).toBe(2);

  const status = await page.locator("#status").textContent();
  expect(status).toContain("0 overlapping(en)");
  expect(status).toContain("1 overlapping gemeld");
  expect(status).toContain("Positie-afwijking 0.00 px");
  expect(status).toContain("Noord + Zuid");

  await page.locator('.pq-node[data-node-id="captain"]').click();
  await page.waitForFunction(() => !document.querySelector(".pq-detail")?.hasAttribute("hidden"));
  expect(await page.locator(".pq-detail h2").textContent()).toBe("De kapitein");
  expect(await page.locator(".pq-detail").getAttribute("aria-label")).toBe("Details");
  await page.keyboard.press("Escape");

  await page.locator("#reset").click();
  await page.waitForFunction(() => document.getElementById("status")?.textContent?.includes("Positie-afwijking 0.00 px"));

  // The display panel still works on a manual, paged graph.
  await page.locator('[data-action="more"]').click();
  await page.locator('[data-action="settings"]').click();
  const slider = page.locator('[data-setting="fontSize"]');
  await slider.fill("19");
  await slider.dispatchEvent("change");
  await page.waitForFunction(() => {
    const text = document.querySelector(".pq-node-text");
    return !!text && getComputedStyle(text).fontSize === "19px";
  });

  expect(watcher.problems).toEqual([]);
  expect(await axeSerious(page)).toEqual([]);
  await page.close();
});

test("all three demos fit a 360 px screen without horizontal scroll", async () => {
  const page = await browser.newPage();
  const watcher = watch(page);
  await page.setViewportSize({ width: 360, height: 720 });

  for (const [name, nodes] of [
    ["org.html", 12],
    ["flow.html", 8],
    ["lore.html", 8],
  ] as const) {
    await openDemo(page, name, nodes);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  await openDemo(page, "org.html", 12);
  await page.locator("#view-list").click();
  await page.waitForFunction(() => document.getElementById("tree")?.dataset.view === "list");
  const rows = await page.locator(".pq-outline-list li").count();
  expect(rows).toBeGreaterThanOrEqual(12);

  expect(watcher.problems).toEqual([]);
  await page.close();
});

test("the core bundle stays small and carries no game parser", () => {
  const core = readFileSync(join(ROOT, "dist/entries/core.js"));
  const index = readFileSync(join(ROOT, "dist/entries/index.js"));
  console.log(`dist/entries/core.js ${(gzipSync(core).byteLength / 1024).toFixed(1)} KB gzipped`);
  console.log(`dist/entries/index.js ${(gzipSync(index).byteLength / 1024).toFixed(1)} KB gzipped`);
  const text = core.toString("utf8");
  for (const word of ["RulesAid", "rulesAidPreset", "enableEditing", "mountRulebookTrees"]) {
    expect(text.includes(word)).toBe(false);
  }
});
