/** Small output files: 404, sitemap, robots and the build manifest. */
import { BASE_URL, slugify } from "../manifest.mjs";
import { escapeHTML, gameUrl, icon, page } from "./page.mjs";

/** The page where a reader builds a tree from scratch. */
export function renderNew() {
  const content = `<main id="main" class="new-tree">
  <header class="new-head">
    <h1 data-i18n="new.title">Make a new tree</h1>
    <p class="lede" data-i18n="new.lede">Add steps with the editor. Your tree is saved in this browser.</p>
    <p><button class="button" type="button" id="new-reset" data-i18n="new.reset">Start over</button></p>
  </header>
  <div id="pq-new"></div>
</main>`;
  return page({
    title: "Make a new tree - Pandaqi Rules Aid",
    description: "Build your own decision tree for a board game.",
    path: "/new/",
    content,
    bodyClass: "page-game page-new",
  });
}

export function render404(entries) {
  const links = entries
    .slice(0, 6)
    .map((entry) => `<li><a href="${gameUrl(entry.slug)}">${escapeHTML(entry.title)}</a></li>`)
    .join("");
  const content = `<main id="main" class="narrow">
  <p class="eyebrow">404</p>
  <h1 data-i18n="notfound.title">Tree not found</h1>
  <p class="lede" data-i18n="notfound.lede">This page is not in the gallery. It may have moved, or the link has a typo.</p>
  <p><a class="button button--primary" href="/" data-i18n="notfound.back">Back to the gallery</a></p>
  <h2 data-i18n="notfound.try">Try one of these</h2>
  <ul class="plain-list">${links}</ul>
</main>`;
  return page({
    title: "Tree not found - Pandaqi Rules Aid",
    description: "This tree is not in the gallery.",
    path: "/404.html",
    content,
    bodyClass: "page-404",
  });
}

export function renderSitemap(entries) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    `<url><loc>${BASE_URL}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>`,
    ...entries.map(
      (entry) =>
        `<url><loc>${BASE_URL}/${escapeHTML(slugify(entry.slug))}/</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>`,
    ),
  ].join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function renderRobots() {
  return `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
}

export function renderManifest(entries) {
  return `${JSON.stringify({ generated: new Date().toISOString(), base: BASE_URL, games: entries }, null, 2)}\n`;
}

export { icon };
