/** Shared server, browser and console checks for the interaction browser tests. */
import { chromium, type Browser, type Page } from "playwright";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
export const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

export function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

export interface InteractionHarness {
  start(): Promise<void>;
  stop(): Promise<void>;
  url(path: string): string;
  newPage(options?: Parameters<Browser["newPage"]>[0]): Promise<Page>;
}

export function createInteractionHarness(): InteractionHarness {
  let server: ReturnType<typeof Bun.serve>;
  let browser: Browser;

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
    url(path: string) {
      return `http://127.0.0.1:${server.port}${path}`;
    },
    newPage(options) {
      return browser.newPage(options);
    },
  };
}
