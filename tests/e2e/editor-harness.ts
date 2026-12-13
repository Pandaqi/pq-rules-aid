/** Shared server and page setup for the editor browser tests. */
import { chromium, type Browser, type Page } from "playwright";
import { join } from "node:path";

export const ROOT = join(import.meta.dir, "../..");
export const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

export interface EditorHarness {
  start(): Promise<void>;
  stop(): Promise<void>;
  url(): string;
  newPage(): Promise<Page>;
  openPage(): Promise<{ page: Page; problems: string[] }>;
  edges(page: Page): Promise<number>;
  nodes(page: Page): Promise<number>;
}

export function createEditorHarness(): EditorHarness {
  let server: ReturnType<typeof Bun.serve>;
  let browser: Browser;

  const url = (): string => `http://127.0.0.1:${server.port}/examples/editor.html`;

  const newPage = (): Promise<Page> => browser.newPage();

  const edges = (page: Page): Promise<number> => page.locator(".pq-edge").count();
  const nodes = (page: Page): Promise<number> => page.locator(".pq-node").count();

  return {
    async start() {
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
    },
    async stop() {
      await browser?.close();
      server?.stop(true);
    },
    url,
    newPage,
    async openPage() {
      const page = await newPage();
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
    },
    edges,
    nodes,
  };
}
