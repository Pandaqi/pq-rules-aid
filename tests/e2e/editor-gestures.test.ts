import { afterAll, beforeAll, expect, test } from "bun:test";
import { AXE, createEditorHarness } from "./editor-harness";

const harness = createEditorHarness();
beforeAll(() => harness.start());
afterAll(() => harness.stop());

test("keyboard only: select, edit, add child and save", async () => {
  const { page, problems } = await harness.openPage();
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

  // A mouse click right after typing on the canvas must not be lost.
  await page.locator('[data-section="files"] summary').click();
  await page.getByRole("button", { name: "Download", exact: true }).waitFor();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download", exact: true }).focus().then(() => page.keyboard.press("Enter")),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.ruletree$/);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("the left rail shrinks the canvas, Display settings stays usable, Reset layout clears pins", async () => {
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  const widths = await page.evaluate(() => {
    const stage = document.querySelector(".pq-stage")?.getBoundingClientRect().width ?? 0;
    const canvas = document.querySelector(".pq-canvas")?.getBoundingClientRect().width ?? 0;
    return { stage, canvas };
  });
  expect(widths.stage - widths.canvas).toBeGreaterThan(250);

  await page.locator('[data-action="more"]').click();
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

  await page.locator('[data-section="files"] summary').click();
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
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  const before = await harness.nodes(page);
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
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  await page.locator('.pq-node[data-node-id="turn"]').click();
  expect(await page.locator('.pq-node[data-node-id="turn"] .pq-link-handle').count()).toBe(1);
  const before = await harness.edges(page);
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
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  const nodeCount = await harness.nodes(page);
  const edgeCount = await harness.edges(page);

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
  expect(await harness.edges(page)).toBe(edgeCount + 1);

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
  const { page, problems } = await harness.openPage();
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

  const before = await harness.nodes(page);
  await page.locator('.pq-node[data-node-id="trade"]').click();
  await page.keyboard.press("Delete");
  await page.waitForFunction(() => !document.querySelector('.pq-node[data-node-id="trade"]'));
  expect(await harness.nodes(page)).toBe(before - 1);
  await page.keyboard.press("Control+z");
  await page.waitForSelector('.pq-node[data-node-id="trade"]');
  expect(await harness.nodes(page)).toBe(before);

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 30000 });

test("pull a line away to sever it", async () => {
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  const before = await harness.edges(page);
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
  const { page, problems } = await harness.openPage();
  page.setDefaultTimeout(8000);
  const before = await harness.nodes(page);
  const edgeCount = await harness.edges(page);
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
  expect(await harness.edges(page)).toBe(edgeCount + 1);
  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 30000 });

test("axe finds no serious or critical issues in the editor", async () => {
  const { page, problems } = await harness.openPage();
  await page.addScriptTag({ path: AXE });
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
