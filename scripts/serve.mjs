import { existsSync, readdirSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
  ".ruletree": "text/plain; charset=utf-8",
};

function escapeHtml(text) {
  return text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

function listing(directory, urlPath) {
  const entries = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith(".") && entry.name !== "node_modules")
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
  const items = entries
    .map((entry) => {
      const name = `${entry.name}${entry.isDirectory() ? "/" : ""}`;
      return `<li><a href="${escapeHtml(join(urlPath, name))}">${escapeHtml(name)}</a></li>`;
    })
    .join("\n");
  return `<!doctype html><meta charset="utf-8"><title>${escapeHtml(urlPath)}</title>
<h1>${escapeHtml(urlPath)}</h1><ul>${items}</ul>`;
}

/** Start a static server for one folder. Returns the Bun server (port 0 picks a free port). */
export function serve(rootFolder = ".", port = 4173) {
  const base = resolve(rootFolder);
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(request) {
      const url = new URL(request.url);
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith("/")) pathname += "index.html";
      const target = normalize(join(base, pathname));
      if (target !== base && !target.startsWith(base + sep)) {
        return new Response("Forbidden", { status: 403 });
      }
      if (!existsSync(target)) return new Response("Not found", { status: 404 });
      const info = statSync(target);
      if (info.isDirectory()) {
        const index = join(target, "index.html");
        if (existsSync(index)) return new Response(Bun.file(index));
        return new Response(listing(target, url.pathname), {
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      return new Response(Bun.file(target), {
        headers: { "content-type": MIME[extname(target).toLowerCase()] ?? "application/octet-stream" },
      });
    },
  });
}

if (import.meta.main) {
  const port = Number(process.argv[3] ?? 4173);
  const server = serve(process.argv[2] ?? ".", port);
  console.log(`pq-rules-aid dev server: http://127.0.0.1:${server.port}/examples/blank.html`);
}
