import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";

export const ROOT = join(import.meta.dir, "../../..");
export const DIST = join(ROOT, "dist-gallery");
export const AXE = join(ROOT, "node_modules/axe-core/axe.min.js");

let built = false;

function build(): number {
  if (!built) {
    const result = Bun.spawnSync([process.execPath, "run", "scripts/build-gallery.mjs"], {
      cwd: ROOT,
      stdout: "pipe",
      stderr: "pipe",
    });
    if (result.exitCode !== 0) {
      throw new Error(
        `gallery build failed:\n${result.stdout.toString()}\n${result.stderr.toString()}`,
      );
    }
    built = true;
  }
  if (!existsSync(join(DIST, "index.html"))) throw new Error("dist-gallery/index.html is missing");
  return (
    JSON.parse(readFileSync(join(DIST, "manifest.json"), "utf8")) as { games: unknown[] }
  ).games.length;
}

export interface Gallery {
  server: ReturnType<typeof Bun.serve>;
  browser: Browser;
  cardCount: number;
  url(path: string): string;
  watch(page: Page): string[];
  stop(): Promise<void>;
}

export async function startGallery(): Promise<Gallery> {
  const cardCount = build();
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith("/")) pathname += "index.html";
      if (pathname === "/") pathname = "/index.html";
      const file = Bun.file(join(DIST, pathname));
      if (!(await file.exists())) return new Response("Not found", { status: 404 });
      return new Response(file);
    },
  });
  const browser = await chromium.launch();
  const origin = `http://127.0.0.1:${server.port}`;

  return {
    server,
    browser,
    cardCount,
    url: (path) => `${origin}${path}`,
    watch(page) {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("requestfailed", (request) => {
        // A reload cancels previews that are still loading; that is not a fault.
        if (request.failure()?.errorText === "net::ERR_ABORTED") return;
        if (request.url().startsWith(origin)) {
          problems.push(`request failed: ${request.url()}`);
        }
      });
      page.on("response", (response) => {
        if (response.url().startsWith(origin) && response.status() >= 400) {
          problems.push(`${response.status()} ${response.url()}`);
        }
      });
      return problems;
    },
    async stop() {
      await browser.close();
      server.stop(true);
    },
  };
}
