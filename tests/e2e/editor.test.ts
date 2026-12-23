import { afterAll, beforeAll, expect, test } from "bun:test";
import { createEditorHarness } from "./editor-harness";

const harness = createEditorHarness();
beforeAll(() => harness.start());
afterAll(() => harness.stop());

test("the editor enables, edits text, adds a child and undoes", async () => {
  const { page, problems } = await harness.openPage();
  expect(await page.locator(".pq-editor").isVisible()).toBe(true);
  expect(await page.locator('.pq-node[data-node-id="turn"]').getAttribute("class")).toContain(
    "is-edit-selected",
  );

  const before = await harness.nodes(page);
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
  const { page, problems } = await harness.openPage();
  const before = await harness.edges(page);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.locator('.pq-node[data-node-id="trade"]').click();
  await page.waitForFunction((count) => document.querySelectorAll(".pq-edge").length === count + 1, before);

  const selected = await page.evaluate(() => {
    const demo = (window as unknown as { demo: { editor: { getDoc(): { edges: { from: string; to: string }[] } } } }).demo;
    return demo.editor.getDoc().edges.find((edge) => edge.from === "turn" && edge.to === "trade");
  });
  expect(selected).toBeTruthy();

  await page.locator('[data-section="links"] summary').click();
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
  const { page, problems } = await harness.openPage();
  await page.locator('.pq-node[data-node-id="trade"]').click();
  const remove = page.locator(".pq-button--danger").first();
  await remove.click();
  await page.waitForFunction(() =>
    document.querySelector(".pq-editor-message")?.textContent?.includes("Delete"),
  );
  await remove.click();
  await page.waitForFunction(() => !document.querySelector('.pq-node[data-node-id="trade"]'));

  await page.locator('[data-section="files"]:not([open]) summary').click();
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

  await page.locator('[data-section="files"]:not([open]) summary').click({ timeout: 1000 }).catch(() => {});
  await page.getByRole("button", { name: "Share link", exact: true }).click();
  await page.waitForFunction(() => location.hash.startsWith("#pq-tree="));
  expect(page.url()).toContain("#pq-tree=");

  expect(problems).toEqual([]);
  await page.close();
}, { timeout: 20000 });

test("download gives the canonical text", async () => {
  const { page, problems } = await harness.openPage();
  await page.locator('[data-section="files"]:not([open]) summary').click({ timeout: 1000 }).catch(() => {});
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download", exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.ruletree$/);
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
  const { page, problems } = await harness.openPage();
  await page.locator('#tree input[type="file"]').setInputFiles({
    name: "broken.ruletree",
    mimeType: "text/plain",
    buffer: Buffer.from("Your turn begins @turn\n  --> @ghost\n", "utf8"),
  });
  await page.locator(".pq-editor-diagnostic.is-error").first().waitFor({ state: "visible" });
  expect(await page.locator(".pq-editor-diagnostic.is-error").count()).toBeGreaterThan(0);

  await page.locator('[data-section="files"]:not([open]) summary').click({ timeout: 1000 }).catch(() => {});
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
  const page = await harness.newPage();
  await page.goto(harness.url());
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

