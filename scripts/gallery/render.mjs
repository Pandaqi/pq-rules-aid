/**
 * HTML for the gallery. Pure functions: build and tests call them with plain
 * data. Every inserted string goes through one escapeHTML helper.
 */
import { BASE_URL, humanRange, slugify } from "./manifest.mjs";

const NOTE = "These trees are original summaries, not official rules. Check the official rulebook.";

export function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}

/** A text/plain block cannot contain its own closing tag. */
export function embedSource(text) {
  return String(text ?? "")
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--");
}

export function embedJSON(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function titleCase(value) {
  return String(value ?? "")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function gameUrl(slug) {
  return `/${escapeHTML(slug)}/`;
}

export function canonicalFor(path) {
  return `${BASE_URL}${path}`;
}

function page({ title, description, path, content, bodyClass = "", head = "" }) {
  const canonical = canonicalFor(path);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
<meta name="description" content="${escapeHTML(description)}">
<link rel="canonical" href="${escapeHTML(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pandaqi Game Trees">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:url" content="${escapeHTML(canonical)}">
<meta property="og:image" content="${BASE_URL}/og.svg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>(function(){try{var m=localStorage.getItem("pq-gallery:display");if(!m){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.displayMode=m;}catch(e){}})();</script>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/tree.css">
<link rel="stylesheet" href="/style.css">
${head}</head>
<body class="${escapeHTML(bodyClass)}">
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-head">
  <a class="wordmark" href="/"><span class="wordmark-mark" aria-hidden="true">PQ</span> <span>Game&nbsp;Trees</span></a>
  <nav class="site-nav" aria-label="Site">
    <a href="/" aria-current="${path === "/" ? "page" : "false"}">Gallery</a>
    <a href="/#syntax">Syntax</a>
    <a href="https://github.com/Pandaqi/pq-gametrees" rel="noopener">GitHub</a>
    <a href="https://github.com/Pandaqi/pq-gametrees#readme" rel="noopener">Docs</a>
  </nav>
  <button class="theme-toggle" id="theme-toggle" type="button" aria-pressed="false">Dark mode</button>
</header>
${content}
<footer class="site-foot">
  <nav aria-label="Footer">
    <a href="/">Gallery</a>
    <a href="https://github.com/Pandaqi/pq-gametrees" rel="noopener">GitHub</a>
    <a href="${BASE_URL}/sitemap.xml">Sitemap</a>
    <span>MIT</span>
  </nav>
  <p>${escapeHTML(NOTE)}</p>
</footer>
<script type="module" src="/app.js"></script>
</body>
</html>`;
}

function filters() {
  return `<form class="filters" role="search" id="gallery-filters" aria-label="Filter the trees">
  <label class="field field--search">
    <span>Search</span>
    <input id="filter-q" type="search" name="q" autocomplete="off" placeholder="Game, tag or idea">
  </label>
  <label class="field">
    <span>Players</span>
    <select id="filter-players" name="players">
      <option value="any">Any</option>
      <option value="2">2</option>
      <option value="3">3</option>
      <option value="4">4</option>
      <option value="5+">5+</option>
    </select>
  </label>
  <label class="field">
    <span>Time</span>
    <select id="filter-time" name="time">
      <option value="any">Any</option>
      <option value="under30">Under 30 min</option>
      <option value="30-60">30–60 min</option>
      <option value="60plus">60+ min</option>
    </select>
  </label>
  <label class="field">
    <span>Complexity</span>
    <select id="filter-complexity" name="complexity">
      <option value="any">Any</option>
      <option value="light">Light</option>
      <option value="medium">Medium</option>
      <option value="heavy">Heavy</option>
    </select>
  </label>
  <button class="button button--quiet" id="filter-clear" type="button">Clear</button>
</form>`;
}

function syntaxBlock() {
  return `<section class="syntax" id="syntax" aria-labelledby="syntax-title">
  <div class="section-head">
    <h2 id="syntax-title">A tree is a text file</h2>
    <a class="text-link" href="https://github.com/Pandaqi/pq-gametrees#readme" rel="noopener">Read the docs</a>
  </div>
  <p class="lede">Write an outline, or write Markdown headings. Add a jump with <code>--&gt;</code>. The tree does the rest.</p>
  <div class="syntax-grid">
    <figure class="syntax-card">
      <figcaption>Outline</figcaption>
      <pre tabindex="0"><code>Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --&gt; @act
      [no] Produce resources --&gt; @act
  Take one action @act</code></pre>
    </figure>
    <figure class="syntax-card">
      <figcaption>Markdown headings</figcaption>
      <pre tabindex="0"><code>## turn: Your turn begins
### roll: Roll the dice
#### seven: Rolled a 7?
##### [yes] Move the robber --&gt; @act
##### [no] Produce resources --&gt; @act</code></pre>
    </figure>
  </div>
</section>`;
}

/** One line a person can read on the card and the game page. */
export function summaryLine(entry) {
  return `${humanRange(entry.players)} players · ${humanRange(entry.time)} min · ${titleCase(entry.complexity)}`;
}

export function renderIndex({ entries, heroSource = "", heroEntry }) {
  const hero = heroEntry ?? entries.find((entry) => entry.slug.startsWith("catan")) ?? entries[0];
  const data = { games: entries, heroSlug: hero?.slug ?? "" };
  const noscriptList = entries
    .map(
      (entry) =>
        `<li><a href="${gameUrl(entry.slug)}">${escapeHTML(entry.title)}</a> <span class="muted">${escapeHTML(summaryLine(entry))}</span></li>`,
    )
    .join("\n      ");
  const content = `<main id="main">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow">Board game rulebooks, turned into trees</p>
      <h1 id="hero-title">Follow one turn. Skip the wall of text.</h1>
      <p class="lede">Clear, printable decision trees for the games on your shelf. Pick a game, read one turn, play tonight.</p>
      <div class="hero-actions">
        <a class="button button--primary" href="#gallery">Browse the trees</a>
        <a class="button" href="https://github.com/Pandaqi/pq-gametrees#readme" rel="noopener">Make your own</a>
      </div>
    </div>
    <div class="hero-art">
      ${
        hero
          ? `<div id="pq-hero" class="preview preview--hero" aria-hidden="true"></div>
      <script type="text/plain" id="pq-hero-source">${embedSource(heroSource)}</script>`
          : ""
      }
      <noscript><p class="muted">JavaScript draws the example tree. Every tree below has a downloadable source file.</p></noscript>
    </div>
  </section>

  <section class="gallery" id="gallery" aria-labelledby="gallery-title">
    <div class="section-head">
      <h2 id="gallery-title">The trees</h2>
      <p class="result-count" id="result-count" role="status" aria-live="polite">${entries.length} trees</p>
    </div>
    ${filters()}
    <div class="grid" id="gallery-grid"></div>
    <p class="empty" id="gallery-empty" hidden>No trees match. <button class="text-link" id="empty-clear" type="button">Clear the filters.</button></p>
    <noscript>
      <ul class="noscript-list">
      ${noscriptList}
      </ul>
    </noscript>
  </section>

  ${syntaxBlock()}
  <script type="application/json" id="pq-gallery-data">${embedJSON(data)}</script>
</main>`;
  return page({
    title: "Pandaqi Game Trees — one turn, one tree",
    description:
      "Beautiful, printable decision trees for board games. Read one turn, print it, and play tonight. Free and open source.",
    path: "/",
    content,
    bodyClass: "page-home",
  });
}

export function renderGamePage({ entry, source, prev, next }) {
  const syntax = titleCase(entry.format);
  const unit = /round/i.test(entry.title) ? "round" : "turn";
  const fileUrl = `/trees/${encodeURIComponent(entry.file)}`;
  const downloadLabel = `Download .${entry.file.endsWith(".md") ? "gametree.md" : "gametree"}`;
  const headingNote =
    entry.format === "headings"
      ? `<p class="muted">This tree uses Markdown headings. The same graph would work as an outline.</p>`
      : "";
  const pager = `<nav class="pager" aria-label="More trees">
    ${
      prev
        ? `<a class="pager-link" href="${gameUrl(prev.slug)}"><span class="pager-kicker">Previous</span>${escapeHTML(prev.title)}</a>`
        : `<span></span>`
    }
    ${
      next
        ? `<a class="pager-link pager-link--next" href="${gameUrl(next.slug)}"><span class="pager-kicker">Next</span>${escapeHTML(next.title)}</a>`
        : `<span></span>`
    }
  </nav>`;
  const content = `<main id="main">
  <div class="print-header">
    <p class="eyebrow">Pandaqi Game Trees</p>
    <h1>${escapeHTML(entry.title)}</h1>
    <p>${escapeHTML(summaryLine(entry))} · ${escapeHTML(syntax)}</p>
    <p class="print-url">${escapeHTML(canonicalFor(`/${slugify(entry.slug)}/`))}</p>
    <p class="print-note">${escapeHTML(NOTE)}</p>
  </div>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="/">Gallery</a><span aria-hidden="true">/</span><span aria-current="page">${escapeHTML(entry.title)}</span>
  </nav>
  <header class="game-head">
    <div class="game-intro">
      <p class="eyebrow">Game tree · ${escapeHTML(syntax)}</p>
      <h1>${escapeHTML(entry.title)}</h1>
      <ul class="meta-row">
        <li><span class="meta-label">Players</span> ${escapeHTML(humanRange(entry.players))}</li>
        <li><span class="meta-label">Time</span> ${escapeHTML(humanRange(entry.time))} min</li>
        <li><span class="meta-label">Complexity</span> ${escapeHTML(titleCase(entry.complexity))}</li>
        <li><span class="meta-label">Syntax</span> ${escapeHTML(syntax)}</li>
      </ul>
      <p class="lede">One ${unit}, from the first choice to the next player. The rulebook covers the rest.</p>
      <p class="tags">${entry.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join(" ")}</p>
    </div>
    <div class="game-actions">
      <button class="button button--primary" id="play-tree" type="button">Play</button>
      <button class="button" id="print-tree" type="button">Print</button>
      <button class="button" id="edit-tree" type="button">Edit</button>
      <a class="button" id="download-tree" href="${escapeHTML(fileUrl)}" download>${escapeHTML(downloadLabel)}</a>
    </div>
  </header>
  <p class="status" id="pq-game-status" role="status" aria-live="polite"></p>
  <div id="pq-game" class="game-tree"></div>
  <noscript>
    <p class="notice">JavaScript draws the tree. You can still <a href="${escapeHTML(fileUrl)}" download>download the source file</a> and read it as text.</p>
  </noscript>
  <details class="source-block">
    <summary>View the tree source <span class="badge">${escapeHTML(syntax)}</span></summary>
    <div class="source-actions">
      <button class="button button--quiet" id="copy-source" type="button">Copy text</button>
      <a class="text-link" href="${escapeHTML(fileUrl)}" download>${escapeHTML(downloadLabel)}</a>
    </div>
    <pre id="pq-source-text" tabindex="0"></pre>
    ${headingNote}
  </details>
  ${pager}
  <aside class="rules-note">
    <p><strong>Not official rules.</strong> This tree is an original summary to help you play. <a href="${escapeHTML(entry.source)}" rel="noopener">Read the official rules</a>.</p>
  </aside>
  <script type="text/plain" id="pq-tree-source">${embedSource(source)}</script>
  <script type="application/json" id="pq-game-meta">${embedJSON({ slug: entry.slug, file: entry.file, direction: entry.direction })}</script>
</main>`;
  return page({
    title: `${entry.title} — Pandaqi Game Trees`,
    description: `${entry.title}: a one-turn decision tree for ${humanRange(entry.players)} players, about ${humanRange(entry.time)} minutes.`,
    path: `/${slugify(entry.slug)}/`,
    content,
    bodyClass: "page-game",
  });
}

export function render404(entries) {
  const links = entries
    .slice(0, 6)
    .map((entry) => `<li><a href="${gameUrl(entry.slug)}">${escapeHTML(entry.title)}</a></li>`)
    .join("");
  const content = `<main id="main" class="narrow">
  <p class="eyebrow">404</p>
  <h1>Tree not found</h1>
  <p class="lede">This page is not in the gallery. It may have moved, or the link has a typo.</p>
  <p><a class="button button--primary" href="/">Back to the gallery</a></p>
  <h2>Try one of these</h2>
  <ul class="plain-list">${links}</ul>
</main>`;
  return page({
    title: "Tree not found — Pandaqi Game Trees",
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

export { NOTE };
