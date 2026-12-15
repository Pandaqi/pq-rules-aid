import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../../..");
const TEMPLATES = join(ROOT, "templates");

// The gallery build scripts are plain JS; the tests share their functions.
// @ts-ignore -- no declaration file for the build helper
import { buildManifest, isLocaleVariant, templateFiles } from "../../../scripts/gallery/manifest.mjs";
// @ts-ignore -- plain JS build helper, there are no declarations
import { embedSource, escapeHTML, renderGamePage, renderIndex } from "../../../scripts/gallery/render.mjs";

interface Entry {
  slug: string;
  title: string;
  format: string;
  players: string;
  time: string;
  complexity: string;
  tags: string[];
  nodeCount: number;
  source: string;
  file: string;
  direction: string;
}

interface ManifestResult {
  records: { file: string; text: string; entry?: Entry; problems: string[] }[];
  entries: Entry[];
  problems: string[];
}

const manifest = buildManifest(TEMPLATES) as ManifestResult;
const temporary: string[] = [];

afterAll(() => {
  for (const folder of temporary) rmSync(folder, { recursive: true, force: true });
});

describe("gallery templates", () => {
  test("every template has valid metadata and a valid graph", () => {
    expect(manifest.problems).toEqual([]);
    expect(manifest.entries.length).toBeGreaterThanOrEqual(100);
  });

  test("the gallery covers 100 distinct games", () => {
    const games = new Set(manifest.entries.map((entry) => entry.title.split(":")[0].trim()));
    expect(manifest.entries.length).toBeGreaterThanOrEqual(102);
    expect(games.size).toBeGreaterThanOrEqual(100);
  });

  test("both formats are in the manifest", () => {
    const formats = new Set(manifest.entries.map((entry) => entry.format));
    expect(formats.has("outline")).toBe(true);
    expect(formats.has("headings")).toBe(true);
    expect(manifest.entries.filter((entry) => entry.format === "headings").length).toBeGreaterThanOrEqual(3);
  });

  test("a heading template uses a label and a jump", () => {
    const headings = manifest.records.filter(
      (record) => record.entry?.format === "headings" && record.text,
    );
    expect(
      headings.some((record) => /\[(yes|no|can pay|cannot pay)\]/.test(record.text)),
    ).toBe(true);
    expect(headings.some((record) => record.text.includes("-->"))).toBe(true);
  });

  test("slugs are unique and files exist", () => {
    const slugs = manifest.entries.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const files = templateFiles(TEMPLATES).filter((file: string) => !isLocaleVariant(file));
    expect(files.length).toBe(manifest.entries.length);
  });

  test("every game is printable and has a rules source link", () => {
    for (const entry of manifest.entries) {
      expect(entry.source.startsWith("https://")).toBe(true);
      expect(entry.nodeCount).toBeGreaterThanOrEqual(4);
      expect(entry.nodeCount).toBeLessThanOrEqual(60);
    }
  });

  test("every tree has a variant in every translated tree language", () => {
    // The interface ships in fourteen languages. The tree texts themselves are
    // translated in seven; the other languages show the English tree with a note.
    const wanted = ["de", "es", "fr", "it", "nl", "pt"];
    const entries = manifest.entries as (Entry & { variants?: Record<string, unknown> })[];
    const missing: string[] = [];
    for (const entry of entries) {
      for (const code of wanted) {
        if (!entry.variants?.[code]) missing.push(`${entry.file}: ${code}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("gallery HTML", () => {
  const entry: Entry = {
    slug: "escaping-test",
    title: 'Bad <&"> title',
    format: "outline",
    players: "2-4",
    time: "30",
    complexity: "light",
    tags: ["test", "escape"],
    nodeCount: 2,
    source: "https://example.com/rules?a=1&b=2",
    file: "escaping-test.ruletree",
    direction: "down",
  };

  test("escapeHTML covers every tag character", () => {
    expect(escapeHTML('<a href="x">&')).toBe("&lt;a href=&quot;x&quot;&gt;&amp;");
  });

  test("a hostile title and source cannot break the page", () => {
    const html = renderGamePage({
      entry,
      source: "Start\n  <script>alert(1)</script>",
    }) as string;
    expect(html).toContain("Bad &lt;&amp;&quot;&gt; title");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain('href="https://example.com/rules?a=1&amp;b=2"');
    expect(html.match(/id="pq-tree-source"/g)?.length).toBe(1);

    // The embedded block must not close itself early.
    const marker = html.indexOf('id="pq-tree-source"');
    const opening = html.indexOf(">", marker) + 1;
    const embedded = html.slice(opening, html.indexOf("</script>", opening));
    expect(embedded).toContain("alert(1)");
    expect(embedded.includes("</script")).toBe(false);
    expect(embedSource("x</script>y")).not.toContain("</script");
  });

  test("embedSource escapes the closing script tag", () => {
    expect(embedSource("a</script>b")).toBe("a<\\/script>b");
  });

  test("the index escapes titles and lists every game without JavaScript", () => {
    const html = renderIndex({
      entries: [entry],
      heroEntry: entry,
      heroSource: "Start",
    }) as string;
    expect(html).toContain("Bad &lt;&amp;&quot;&gt; title");
    expect(html).toContain('id="pq-gallery-data"');
    expect(html).toContain('class="noscript-list"');
    expect(html).toContain("/escaping-test/");
  });
});

describe("gallery build", () => {
  test(
    "builds one page per template into a clean folder",
    () => {
      const out = mkdtempSync(join(tmpdir(), "pq-gallery-"));
      temporary.push(out);
      const build = Bun.spawnSync([process.execPath, "run", "scripts/build-gallery.mjs"], {
        cwd: ROOT,
        env: { ...process.env, GALLERY_OUT: out },
        stdout: "pipe",
        stderr: "pipe",
      });
      if (build.exitCode !== 0) {
        throw new Error(`build failed:\n${build.stdout.toString()}\n${build.stderr.toString()}`);
      }

      for (const file of [
        "index.html",
        "404.html",
        "sitemap.xml",
        "robots.txt",
        "manifest.json",
        "app.js",
        "app.js.map",
        "style.css",
        "tree.css",
        "tokens.css",
      ]) {
        expect(existsSync(join(out, file))).toBe(true);
      }

      for (const game of manifest.entries) {
        const page = join(out, game.slug, "index.html");
        expect(existsSync(page)).toBe(true);
        const html = readFileSync(page, "utf8");
        expect(html.match(/id="pq-tree-source"/g)?.length).toBe(1);
        expect(html).toContain(escapeHTML(game.title));
        expect(html).toContain('class="rules-aid"');
        expect(html).toContain(`/trees/${game.file}`);
        expect(existsSync(join(out, "trees", game.file))).toBe(true);
      }

      const built = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")) as {
        games: Entry[];
      };
      expect(built.games.length).toBe(manifest.entries.length);

      const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
      expect(sitemap.match(/<loc>/g)?.length).toBe(manifest.entries.length + 1);

      const index = readFileSync(join(out, "index.html"), "utf8");
      expect(index).toContain("pq-gallery-data");
      expect(index).toContain("pq-hero-source");

      const chunks = readdirSync(out).filter((file) => file.endsWith(".js") && file !== "app.js");
      for (const chunk of chunks) {
        expect(existsSync(join(out, chunk))).toBe(true);
      }
    },
    { timeout: 60_000 },
  );
});
