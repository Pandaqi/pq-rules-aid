import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";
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

function url(): string {
  return `http://127.0.0.1:${server.port}/examples/editor.html`;
}

async function openPage(): Promise<{ page: Page; problems: string[] }> {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto(url());
  await page.waitForFunction(
    () => (window as unknown as { demo?: { tree?: { doc?: { nodes?: unknown[] } } } }).demo
      ?.tree?.doc?.nodes?.length,
  );
  await page.waitForSelector(".pq-node");
  // Edit mode fits the tree after the panel column appears. Wait for that
  // layout to settle, or a captured box can move under the pointer.
  await page.waitForTimeout(250);
  return { page, problems };
}

async function edges(page: Page): Promise<number> {
  return page.locator(".pq-edge").count();
}

async function nodes(page: Page): Promise<number> {
  return page.locator(".pq-node").count();
}

test("the editor enables, edits text, adds a child and undoes", async () => {
  const { page, problems } = await openPage();
  expect(await page.locator(".pq-editor").isVisible()).toBe(true);
  expect(await page.locator('.pq-node[data-node-id="turn"]').getAttribute("class")).toContain(
    "is-edit-selected",
  );

  const before = await nodes(page);
  const text = page.locator('[data-field="text"]');
  await text.fill("Your turn now");
  await text.blur();
  await page.waitForFunction(() =>
    document.querySelector('.pq-node[data-node-id="turn"] .pq-node-text')?.textContent?.includes(
      "Your turn now",
    ),
  );

  await page.getByRole("button", { name: "Add child", exact: true }).click();
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count + 1, before);
  const added = await page.evaluate(() => {
    const demo = (window as unknown as { demo: { editor: { getDoc(): { nodes: { id: string; text: string }[] } } } }).demo;
    return demo.editor.getDoc().nodes.find((node) => node.text === "New step")?.id;
  });
  expect(added).toBeTruthy();

  // Escape leaves the inline text field, so Ctrl+Z reaches the editor.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count, before);
  await page.keyboard.press("Control+Shift+z");
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count + 1, before);

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("connect, edge styles and ports survive the text", async () => {
  const { page, problems } = await openPage();
  const before = await edges(page);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.locator('.pq-node[data-node-id="trade"]').click();
  await page.waitForFunction((count) => document.querySelectorAll(".pq-edge").length === count + 1, before);

  const selected = await page.evaluate(() => {
    const demo = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } }).demo;
    return demo.editor.getDoc().edges.find((edge) => edge.from === "turn" && edge.to === "trade");
  });
  expect(selected).toBeTruthy();

  const style = page.locator('[data-field="edgeStyle"]').first();
  await style.selectOption("orthogonal");
  const dash = page.locator('[data-field="edgeDash"]').first();
  await dash.selectOption("dashed");
  const text = await page.evaluate(() => {
    const demo = (window as unknown as { demo: { editor: { getText(): string } } }).demo;
    return demo.editor.getText();
  });
  expect(text).toContain("edgeStyle: orthogonal");
  expect(text).toContain("edgeDash: dashed");

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("delete, format switch and share", async () => {
  const { page, problems } = await openPage();
  await page.locator('.pq-node[data-node-id="trade"]').click();
  const remove = page.locator(".pq-button--danger").first();
  await remove.click();
  await page.waitForFunction(() =>
    document.querySelector(".pq-editor-message")?.textContent?.includes("Delete"),
  );
  await remove.click();
  await page.waitForFunction(() => !document.querySelector('.pq-node[data-node-id="trade"]'));

  const format = page.locator('[data-field="format"]');
  await format.selectOption("headings");
  const headings = await page.evaluate(() => {
    const demo = (window as unknown as { demo: { editor: { getText(): string; getDoc(): { format?: string } } } }).demo;
    return { text: demo.editor.getText(), format: demo.editor.getDoc().format };
  });
  expect(headings.format).toBe("headings");
  expect(headings.text).toContain("format: headings");

  await format.selectOption("outline");
  await page.waitForFunction(() => {
    const demo = (window as unknown as { demo: { editor: { getDoc(): { format?: string } } } }).demo;
    return demo.editor.getDoc().format === "outline";
  });

  await page.getByRole("button", { name: "Share link", exact: true }).click();
  await page.waitForFunction(() => location.hash.startsWith("#pq-tree="));
  expect(page.url()).toContain("#pq-tree=");

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("download gives the canonical text", async () => {
  const { page, problems } = await openPage();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download", exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.gametree$/);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  expect(text).toContain("Your turn begins @turn");
  expect(text).toContain("start: turn");
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("an invalid file shows a diagnostic and still downloads", async () => {
  const { page, problems } = await openPage();
  await page.locator('#tree input[type="file"]').setInputFiles({
    name: "broken.gametree",
    mimeType: "text/plain",
    buffer: Buffer.from("Your turn begins @turn\n  --> @ghost\n", "utf8"),
  });
  await page.locator(".pq-editor-diagnostic.is-error").first().waitFor({ state: "visible" });
  expect(await page.locator(".pq-editor-diagnostic.is-error").count()).toBeGreaterThan(0);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download", exact: true }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  expect(text).toContain("Your turn begins @turn");
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("a draft is offered after a reload and can be restored", async () => {
  const page = await browser.newPage();
  await page.goto(url());
  await page.waitForSelector(".pq-node");
  const text = page.locator('[data-field="text"]');
  await text.fill("Draft turn");
  await text.blur();
  await page.waitForTimeout(600);

  await page.reload();
  await page.waitForSelector(".pq-editor-restore");
  expect(await page.locator(".pq-editor-restore").isVisible()).toBe(true);
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await page.waitForFunction(
    () =>
      (document.querySelector('[data-field="text"]') as HTMLTextAreaElement | null)?.value ===
      "Draft turn",
  );
  await page.close();
}, { timeout: 20000 });

test("keyboard only: select, edit, add child and save", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(5000);
  await page.locator('.pq-node[data-node-id="actions"]').focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () =>
      (document.querySelector('[data-field="text"]') as HTMLTextAreaElement | null)?.value ===
      "What do you do?",
  );

  await page.locator('[data-field="text"]').focus();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Take an action, keyboard only");
  await page.keyboard.press("Tab");
  await page.waitForFunction(() =>
    document.querySelector('.pq-node[data-node-id="actions"] .pq-node-text')?.textContent?.includes(
      "keyboard only",
    ),
  );

  await page.getByRole("button", { name: "Add child", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".pq-node-text")].some((node) =>
      node.textContent?.includes("New step"),
    ),
  );

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download", exact: true }).focus().then(() => page.keyboard.press("Enter")),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.gametree$/);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("the left rail shrinks the canvas, Display settings stays usable, Reset layout clears pins", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const widths = await page.evaluate(() => {
    const stage = document.querySelector(".pq-stage")?.getBoundingClientRect().width ?? 0;
    const canvas = document.querySelector(".pq-canvas")?.getBoundingClientRect().width ?? 0;
    return { stage, canvas };
  });
  expect(widths.stage - widths.canvas).toBeGreaterThan(250);

  await page.getByRole("button", { name: "Display settings", exact: true }).click();
  const settingsUsable = await page.evaluate(() => {
    const settings = document.querySelector(".pq-settings");
    if (!(settings instanceof HTMLElement) || settings.hidden) return false;
    const rect = settings.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 30);
    return !!hit && settings.contains(hit);
  });
  expect(settingsUsable).toBe(true);
  await page.getByRole("button", { name: "Close settings", exact: true }).click();

  const box = await page.locator('.pq-node[data-node-id="trade"]').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + 20, box!.y + 12);
  await page.mouse.down();
  await page.mouse.move(box!.x + 64, box!.y + 52, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { nodes: { pos?: unknown }[] } } } })
      .demo.editor.getDoc();
    return doc.nodes.some((node) => node.pos);
  });

  await page.getByRole("button", { name: "Reset layout", exact: true }).click();
  await page.waitForFunction(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { nodes: { pos?: unknown; size?: unknown }[] } } } })
      .demo.editor.getDoc();
    return doc.nodes.every((node) => !node.pos && !node.size);
  });
  expect(await page.getByRole("button", { name: "Reset layout", exact: true }).count()).toBe(0);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("direct gestures: double-click adds a node and the link handle connects it", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const before = await nodes(page);
  const point = await page.evaluate(() => {
    const canvas = document.querySelector(".pq-canvas");
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    for (let y = rect.top + 24; y < rect.bottom - 24; y += 24) {
      for (let x = rect.left + 24; x < rect.right - 24; x += 24) {
        const hit = document.elementFromPoint(x, y);
        if (
          hit &&
          hit.closest(".pq-canvas") &&
          !hit.closest(".pq-node, .pq-edge, .pq-editor, .pq-toolbar, .pq-detail, .pq-status")
        ) {
          return { x, y };
        }
      }
    }
    return null;
  });
  expect(point).not.toBeNull();
  await page.mouse.dblclick(point!.x, point!.y);
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count + 1, before);
  await page.keyboard.press("Escape");

  const added = await page.evaluate(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { nodes: { id: string; text: string }[] } } } })
      .demo.editor.getDoc();
    return doc.nodes.find((node) => node.text === "New step")?.id ?? null;
  });
  expect(added).not.toBeNull();
  await page.evaluate(() => {
    (window as unknown as { demo: { tree: { fit(): void } } }).demo.tree.fit();
  });
  await page.waitForTimeout(300);
  await page.locator(`.pq-node[data-node-id="${added}"]`).click();
  const handle = await page.locator(`.pq-node[data-node-id="${added}"] .pq-link-handle`).boundingBox();
  const target = await page.locator('.pq-node[data-node-id="turn"]').boundingBox();
  expect(handle).not.toBeNull();
  expect(target).not.toBeNull();
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction((id) => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } })
      .demo.editor.getDoc();
    return doc.edges.some((edge) => edge.from === id && edge.to === "turn");
  }, added as string);

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("a real click selects a line and Delete severs it", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  await page.locator('.pq-node[data-node-id="turn"]').click();
  expect(await page.locator('.pq-node[data-node-id="turn"] .pq-link-handle').count()).toBe(1);
  const before = await edges(page);
  const point = await page.evaluate(() => {
    const edge = document.querySelector('.pq-edge[data-edge-from="actions"][data-edge-to="build"]');
    const hit = edge?.querySelector<SVGPathElement>(".pq-edge-hit");
    if (!hit) return null;
    const length = hit.getTotalLength();
    for (let t = 0.2; t <= 0.8; t += 0.1) {
      const local = hit.getPointAtLength(length * t);
      const matrix = hit.getScreenCTM();
      if (!matrix) continue;
      const x = local.x * matrix.a + local.y * matrix.c + matrix.e;
      const y = local.x * matrix.b + local.y * matrix.d + matrix.f;
      if (document.elementFromPoint(x, y) === hit) return { x, y };
    }
    return null;
  });
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await page.waitForFunction(
    () => document.querySelectorAll(".pq-edge.is-edit-selected").length === 1,
  );
  expect(await page.locator(".pq-node.is-edit-selected").count()).toBe(0);
  await page.keyboard.press("Delete");
  await page.waitForFunction((count) => document.querySelectorAll(".pq-edge").length === count - 1, before);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("drag a hover handle between nodes, onto empty space and onto itself", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const nodeCount = await nodes(page);
  const edgeCount = await edges(page);

  // 1. Drag from a node that is not selected onto another node.
  await page.hover('.pq-node[data-node-id="trade"]');
  const handle = await page.locator('.pq-node[data-node-id="trade"] .pq-link-handle').boundingBox();
  const target = await page.locator('.pq-node[data-node-id="turn"]').boundingBox();
  expect(handle).not.toBeNull();
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } })
      .demo.editor.getDoc();
    return doc.edges.some((edge) => edge.from === "trade" && edge.to === "turn");
  });
  expect(await edges(page)).toBe(edgeCount + 1);

  // 2. Drag onto empty space: a connected step appears there.
  const blank = await page.evaluate(() => {
    const canvas = document.querySelector(".pq-canvas");
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    for (let y = rect.top + 24; y < rect.bottom - 24; y += 24) {
      for (let x = rect.left + 24; x < rect.right - 24; x += 24) {
        const hit = document.elementFromPoint(x, y);
        if (hit?.closest(".pq-canvas") && !hit.closest(".pq-node, .pq-edge, .pq-editor, .pq-toolbar, .pq-detail, .pq-status")) {
          return { x, y };
        }
      }
    }
    return null;
  });
  expect(blank).not.toBeNull();
  await page.hover('.pq-node[data-node-id="trade"]');
  const dragOut = await page.locator('.pq-node[data-node-id="trade"] .pq-link-handle').boundingBox();
  await page.mouse.move(dragOut!.x + dragOut!.width / 2, dragOut!.y + dragOut!.height / 2);
  await page.mouse.down();
  await page.mouse.move(blank!.x, blank!.y, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count + 1, nodeCount);
  await page.keyboard.press("Escape");
  const connectedToNew = await page.evaluate(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[]; nodes: { id: string; text: string }[] } } } })
      .demo.editor.getDoc();
    const fresh = doc.nodes.find((node) => node.text === "New step");
    return !!fresh && doc.edges.some((edge) => edge.from === "trade" && edge.to === fresh.id);
  });
  expect(connectedToNew).toBe(true);

  // 3. Drag onto the same node: a self loop.
  await page.hover('.pq-node[data-node-id="trade"]');
  const selfHandle = await page.locator('.pq-node[data-node-id="trade"] .pq-link-handle').boundingBox();
  const selfTarget = await page.locator('.pq-node[data-node-id="trade"]').boundingBox();
  await page.mouse.move(selfHandle!.x + selfHandle!.width / 2, selfHandle!.y + selfHandle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(selfTarget!.x + selfTarget!.width / 2, selfTarget!.y + selfTarget!.height / 2, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } })
      .demo.editor.getDoc();
    return doc.edges.some((edge) => edge.from === "trade" && edge.to === "trade");
  });

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 30000 });

test("Alt+drag links two nodes, Delete removes a node and undo restores it", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const source = await page.locator('.pq-node[data-node-id="build"]').boundingBox();
  const target = await page.locator('.pq-node[data-node-id="actions"]').boundingBox();
  expect(source).not.toBeNull();
  await page.keyboard.down("Alt");
  await page.mouse.move(source!.x + source!.width / 2, source!.y + source!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
  await page.waitForFunction(() => {
    const doc = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } })
      .demo.editor.getDoc();
    return doc.edges.some((edge) => edge.from === "build" && edge.to === "actions");
  });

  const before = await nodes(page);
  await page.locator('.pq-node[data-node-id="trade"]').click();
  await page.keyboard.press("Delete");
  await page.waitForFunction(() => !document.querySelector('.pq-node[data-node-id="trade"]'));
  expect(await nodes(page)).toBe(before - 1);
  await page.keyboard.press("Control+z");
  await page.waitForSelector('.pq-node[data-node-id="trade"]');
  expect(await nodes(page)).toBe(before);

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 30000 });

test("pull a line away to sever it", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const before = await edges(page);
  const point = await page.evaluate(() => {
    const edge = document.querySelector('.pq-edge[data-edge-from="actions"][data-edge-to="build"]');
    const hit = edge?.querySelector<SVGPathElement>(".pq-edge-hit");
    if (!hit) return null;
    const length = hit.getTotalLength();
    for (let t = 0.3; t <= 0.7; t += 0.1) {
      const local = hit.getPointAtLength(length * t);
      const matrix = hit.getScreenCTM();
      if (!matrix) continue;
      const x = local.x * matrix.a + local.y * matrix.c + matrix.e;
      const y = local.x * matrix.b + local.y * matrix.d + matrix.f;
      if (document.elementFromPoint(x, y) === hit) return { x, y };
    }
    return null;
  });
  expect(point).not.toBeNull();
  await page.mouse.move(point!.x, point!.y);
  await page.mouse.down();
  await page.mouse.move(point!.x + 26, point!.y + 26, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction((count) => document.querySelectorAll(".pq-edge").length === count - 1, before);
  await page.keyboard.press("Control+z");
  await page.waitForFunction((count) => document.querySelectorAll(".pq-edge").length === count, before);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("double-click a line inserts a step in the middle", async () => {
  const { page, problems } = await openPage();
  page.setDefaultTimeout(8000);
  const before = await nodes(page);
  const edgeCount = await edges(page);
  const point = await page.evaluate(() => {
    for (const hit of document.querySelectorAll<SVGPathElement>(".pq-edge-hit")) {
      const length = hit.getTotalLength();
      for (let t = 0.25; t <= 0.75; t += 0.1) {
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
  await page.mouse.dblclick(point!.x, point!.y);
  await page.waitForFunction((count) => document.querySelectorAll(".pq-node").length === count + 1, before);
  await page.keyboard.press("Escape");
  expect(await edges(page)).toBe(edgeCount + 1);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 30000 });

test("axe finds no serious or critical issues in the editor", async () => {
  const { page, problems } = await openPage();
  await page.addScriptTag({ path: join(ROOT, "node_modules/axe-core/axe.min.js") });
  const result = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run(el?: Element): Promise<{ violations: { impact?: string; id: string }[] }> } }).axe;
    return axe.run(document.body);
  });
  const bad = result.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(bad).toEqual([]);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });
