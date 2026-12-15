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

function base(): string {
  return `http://127.0.0.1:${server.port}`;
}

function pageCount(pdf: Buffer): number {
  return (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}


async function prepareTree(page: Page, file: string): Promise<number> {
  // Headless Chromium cannot open the print dialog; keep the print state.
  await page.addInitScript(() => {
    window.print = () => undefined;
  });
  await page.goto(`${base()}/examples/blank.html`);
  await page.evaluate(async (name) => {
    const text = await (await fetch(`/templates/${name}`)).text();
    const api = (window as unknown as {
      PQ_RULES_AID: { RulesAid: new (host: HTMLElement, options: { text: string }) => unknown };
    }).PQ_RULES_AID;
    const host = document.createElement("div");
    host.id = "print-host";
    host.style.width = "900px";
    document.body.replaceChildren(host);
    const tree = new api.RulesAid(host, { text });
    (window as unknown as { printTree: unknown }).printTree = tree;
  }, file);
  await page.waitForSelector("#print-host .pq-node");
  return page.locator("#print-host .pq-node").count();
}

async function printCurrent(
  page: Page,
): Promise<{ nodes: number; texts: number; mmW: number; mmH: number; printed: boolean }> {
  return page.evaluate(() => {
    const api = (window as unknown as {
      PQ_RULES_AID: {
        printTree: (container: HTMLElement, svg: SVGSVGElement, direction: string) => void;
      };
    }).PQ_RULES_AID;
    const tree = (window as unknown as {
      printTree: { element: HTMLElement; svg: SVGSVGElement; direction: string };
    }).printTree;
    api.printTree(tree.element, tree.svg, tree.direction);
    const texts = [...tree.element.querySelectorAll<SVGTextElement>(".pq-node-text")];
    return {
      nodes: tree.element.querySelectorAll(".pq-node").length,
      // Every visible box must also draw a non-empty text run.
      texts: texts.filter((text) => (text.textContent ?? "").trim().length > 0 && text.getBBox().width > 0)
        .length,
      mmW: parseFloat(tree.svg.style.width),
      mmH: parseFloat(tree.svg.style.height),
      printed: tree.element.classList.contains("pq-printing"),
    };
  });
}

test("Catan and Wingspan print on one A4 page without losing nodes", { timeout: 60000 }, async () => {
  for (const file of ["catan-turn.ruletree", "wingspan-turn.ruletree"]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    try {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      const nodes = await prepareTree(page, file);
      const printed = await printCurrent(page);
      expect(printed.printed).toBe(true);
      expect(printed.nodes).toBe(nodes);
      expect(printed.texts).toBe(nodes);
      // A4 is 210 x 297 mm; printTree reserves 10 mm margins.
      expect(printed.mmW).toBeGreaterThan(20);
      expect(printed.mmH).toBeGreaterThan(20);
      // Landscape trees turn the page: the short side still fits 190.5 mm.
      expect(Math.min(printed.mmW, printed.mmH)).toBeLessThanOrEqual(190.5);
      expect(Math.max(printed.mmW, printed.mmH)).toBeLessThanOrEqual(277.5);
      const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
      expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
      expect(pageCount(pdf)).toBe(1);
      expect(problems).toEqual([]);
    } finally {
      await page.close();
    }
  }
});

