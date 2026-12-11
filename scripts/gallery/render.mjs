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
<html lang="en" data-lang="en">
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dosis:wght@500;600;700&family=Elsie&family=Nunito:wght@400;600;700;800&family=Raleway:wght@400;500;600;700&display=swap">
<script>(function(){try{var m=localStorage.getItem("pq-gallery:display");if(!m){m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.displayMode=m;}catch(e){}})();</script>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/tree.css">
<link rel="stylesheet" href="/style.css">
${head}</head>
<body class="${escapeHTML(bodyClass)}">
<a class="skip-link" href="#main" data-i18n="skip">Skip to content</a>
<header class="site-head">
  <a class="wordmark" href="/"><span class="wordmark-mark" aria-hidden="true">PQ</span> <span>Game&nbsp;Trees</span></a>
  <nav class="site-nav" aria-label="Site">
    <a href="/" aria-current="${path === "/" ? "page" : "false"}" data-i18n="nav.gallery">Gallery</a>
    <a href="/#syntax" data-i18n="nav.syntax">Syntax</a>
    <a href="https://github.com/Pandaqi/pq-gametrees" rel="noopener">GitHub</a>
    <a href="https://pandaqi.github.io/pq-gametrees/" rel="noopener" data-i18n="nav.docs">Docs</a>
  </nav>
  <select class="lang-toggle" id="lang-toggle" aria-label="Language" data-i18n-aria-label="language.label">
    <option value="en">English</option>
    <option value="nl">Nederlands</option>
  </select>
  <button class="theme-toggle" id="theme-toggle" type="button" aria-pressed="false">Dark mode</button>
</header>
${content}
<footer class="site-foot">
  <nav aria-label="Footer">
    <a href="/" data-i18n="nav.gallery">Gallery</a>
    <a href="https://github.com/Pandaqi/pq-gametrees" rel="noopener">GitHub</a>
    <a href="${BASE_URL}/sitemap.xml" data-i18n="footer.sitemap">Sitemap</a>
    <span>MIT</span>
  </nav>
  <p data-i18n="footer.note">${escapeHTML(NOTE)}</p>
</footer>
<script type="module" src="/app.js"></script>
</body>
</html>`;
}

function filters() {
  return `<form class="filters" role="search" id="gallery-filters" aria-label="Filter the trees" data-i18n-aria-label="filter.label">
  <label class="field field--search">
    <span data-i18n="filter.search">Search</span>
    <input id="filter-q" type="search" name="q" autocomplete="off" placeholder="Game, tag or idea" data-i18n-placeholder="filter.placeholder">
  </label>
  <label class="field">
    <span data-i18n="filter.players">Players</span>
    <select id="filter-players" name="players">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="2">2</option>
      <option value="3">3</option>
      <option value="4">4</option>
      <option value="5+">5+</option>
    </select>
  </label>
  <label class="field">
    <span data-i18n="filter.time">Time</span>
    <select id="filter-time" name="time">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="under30" data-i18n="filter.under30">Under 30 min</option>
      <option value="30-60" data-i18n="filter.30-60">30–60 min</option>
      <option value="60plus" data-i18n="filter.60plus">60+ min</option>
    </select>
  </label>
  <label class="field">
    <span data-i18n="filter.complexity">Complexity</span>
    <select id="filter-complexity" name="complexity">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="light" data-i18n="filter.light">Light</option>
      <option value="medium" data-i18n="filter.medium">Medium</option>
      <option value="heavy" data-i18n="filter.heavy">Heavy</option>
    </select>
  </label>
  <button class="button button--quiet" id="filter-clear" type="button" data-i18n="filter.clear">Clear</button>
</form>`;
}

function syntaxBlock() {
  return `<section class="syntax" id="syntax" aria-labelledby="syntax-title">
  <div class="section-head">
    <h2 id="syntax-title" data-i18n="syntax.title">A tree is a text file</h2>
    <a class="text-link" href="https://pandaqi.github.io/pq-gametrees/" rel="noopener" data-i18n="syntax.docs">Read the docs</a>
  </div>
  <p class="lede" data-i18n="syntax.lede">Write an outline, or write Markdown headings. Add a jump with <code>--&gt;</code>. The tree does the rest.</p>
  <div class="syntax-grid">
    <figure class="syntax-card">
      <figcaption data-i18n="syntax.outline">Outline</figcaption>
      <pre tabindex="0"><code>Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --&gt; @act
      [no] Produce resources --&gt; @act
  Take one action @act</code></pre>
    </figure>
    <figure class="syntax-card">
      <figcaption data-i18n="syntax.headings">Markdown headings</figcaption>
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
      <p class="eyebrow" data-i18n="hero.eyebrow">Board game rulebooks, turned into trees</p>
      <h1 id="hero-title" data-i18n="hero.title">Follow one turn. Skip the wall of text.</h1>
      <p class="lede" data-i18n="hero.lede">Clear, printable decision trees for the games on your shelf. Pick a game, read one turn, play tonight.</p>
      <div class="hero-actions">
        <a class="button button--primary" href="#gallery" data-i18n="hero.browse">Browse the trees</a>
        <a class="button" href="https://github.com/Pandaqi/pq-gametrees#readme" rel="noopener" data-i18n="hero.make">Make your own</a>
      </div>
    </div>
    <div class="hero-art">
      ${
        hero
          ? `<div id="pq-hero" class="preview preview--hero" aria-hidden="true"></div>
      <script type="text/plain" id="pq-hero-source">${embedSource(heroSource)}</script>`
          : ""
      }
      <noscript><p class="muted" data-i18n="hero.nojs">JavaScript draws the example tree. Every tree below has a downloadable source file.</p></noscript>
    </div>
  </section>

  <section class="gallery" id="gallery" aria-labelledby="gallery-title">
    <div class="section-head">
      <h2 id="gallery-title" data-i18n="gallery.title">The trees</h2>
      <p class="result-count" id="result-count" role="status" aria-live="polite">${entries.length} trees</p>
    </div>
    ${filters()}
    <div class="grid" id="gallery-grid"></div>
    <p class="empty" id="gallery-empty" hidden><span data-i18n="empty.text">No trees match.</span> <button class="text-link" id="empty-clear" type="button" data-i18n="empty.clear">Clear the filters.</button></p>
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

/** Both language sources and the small metadata a page needs to switch live. */
function gameMeta(entry, source) {
  const texts = { en: source };
  const files = { en: entry.file };
  const i18n = {
    en: {
      title: entry.title,
      description: entry.description || `${entry.title}: one turn as a decision tree.`,
      tags: entry.tags,
      format: entry.format,
    },
  };
  for (const [lang, variant] of Object.entries(entry.variants ?? {})) {
    if (variant.text) texts[lang] = variant.text;
    if (variant.file) files[lang] = variant.file;
    i18n[lang] = {
      title: variant.title,
      description: variant.description || `${variant.title}: one turn as a decision tree.`,
      tags: variant.tags ?? entry.tags,
      format: entry.format,
    };
  }
  return {
    slug: entry.slug,
    file: entry.file,
    direction: entry.direction,
    players: entry.players,
    time: entry.time,
    complexity: entry.complexity,
    texts,
    files,
    i18n,
    lang: "en",
  };
}

export function renderGamePage({ entry, source, prev, next }) {
  const syntax = titleCase(entry.format);
  const fileUrl = `/trees/${encodeURIComponent(entry.file)}`;
  const downloadLabel = `Download .${entry.file.endsWith(".md") ? "gametree.md" : "gametree"}`;
  const headingNote =
    entry.format === "headings"
      ? `<p class="muted" data-i18n="game.headingNote">This tree uses Markdown headings. The same graph would work as an outline.</p>`
      : "";
  const pager = `<nav class="pager" aria-label="More trees" data-i18n-aria-label="game.more">
    ${
      prev
        ? `<a class="pager-link" href="${gameUrl(prev.slug)}"><span class="pager-kicker" data-i18n="game.prev">Previous</span>${escapeHTML(prev.title)}</a>`
        : `<span></span>`
    }
    ${
      next
        ? `<a class="pager-link pager-link--next" href="${gameUrl(next.slug)}"><span class="pager-kicker" data-i18n="game.next">Next</span>${escapeHTML(next.title)}</a>`
        : `<span></span>`
    }
  </nav>`;
  const content = `<main id="main">
  <div class="print-header">
    <p class="eyebrow">Pandaqi Game Trees</p>
    <h1 id="print-title">${escapeHTML(entry.title)}</h1>
    <p id="print-summary">${escapeHTML(summaryLine(entry))} · ${escapeHTML(syntax)}</p>
    <p class="print-url">${escapeHTML(canonicalFor(`/${slugify(entry.slug)}/`))}</p>
    <p class="print-note" data-i18n="footer.note">${escapeHTML(NOTE)}</p>
  </div>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="/" data-i18n="game.gallery">Gallery</a><span aria-hidden="true">/</span><span aria-current="page" id="pq-game-crumb">${escapeHTML(entry.title)}</span>
  </nav>
  <header class="game-head">
    <div class="game-intro">
      <p class="eyebrow" id="pq-game-eyebrow">Game tree · ${escapeHTML(syntax)}</p>
      <h1 id="pq-game-title">${escapeHTML(entry.title)}</h1>
      <ul class="meta-row">
        <li><span class="meta-label" data-i18n="game.players">Players</span> ${escapeHTML(humanRange(entry.players))}</li>
        <li><span class="meta-label" data-i18n="game.time">Time</span> ${escapeHTML(humanRange(entry.time))} <span data-i18n="game.min">min</span></li>
        <li><span class="meta-label" data-i18n="game.complexity">Complexity</span> <span id="pq-game-complexity">${escapeHTML(titleCase(entry.complexity))}</span></li>
        <li><span class="meta-label" data-i18n="game.syntax">Syntax</span> <span id="pq-game-syntax">${escapeHTML(syntax)}</span></li>
      </ul>
      <p class="tags" id="pq-game-tags">${entry.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join(" ")}</p>
    </div>
    <div class="game-actions">
      <button class="button button--primary" id="play-tree" type="button" data-i18n="game.play">Play</button>
      <button class="button" id="print-tree" type="button" data-i18n="game.print">Print</button>
      <button class="button" id="edit-tree" type="button" data-i18n="game.edit">Edit</button>
      <button class="button" id="detail-tree" type="button" data-i18n="game.brief">Show the full tree</button>
      <a class="button" id="download-tree" href="${escapeHTML(fileUrl)}" download>${escapeHTML(downloadLabel)}</a>
    </div>
  </header>
  <p class="status" id="pq-game-status" role="status" aria-live="polite"></p>
  <p class="tree-hint" id="pq-tree-hint" data-i18n="game.shortHint">This is the short version. Open the full tree for every step.</p>
  <p class="tree-hint tree-hint--note" id="pq-tree-lang-note" hidden data-i18n="game.englishOnly">This tree is not translated yet. You see the English version.</p>
  <div id="pq-game" class="game-tree"></div>
  <noscript>
    <p class="notice"><span data-i18n="game.nojs">JavaScript draws the tree. You can still</span> <a href="${escapeHTML(fileUrl)}" download>download the source file</a> and read it as text.</p>
  </noscript>
  <details class="source-block">
    <summary><span data-i18n="game.source">View the tree source</span> <span class="badge">${escapeHTML(syntax)}</span></summary>
    <div class="source-actions">
      <button class="button button--quiet" id="copy-source" type="button" data-i18n="game.copy">Copy text</button>
      <a class="text-link" id="source-download" href="${escapeHTML(fileUrl)}" download>${escapeHTML(downloadLabel)}</a>
    </div>
    <pre id="pq-source-text" tabindex="0"></pre>
    ${headingNote}
  </details>
  ${pager}
  <aside class="rules-note">
    <p><strong data-i18n="game.notOfficial">Not official rules.</strong> <span data-i18n="game.notOfficialBody">This tree is an original summary to help you play.</span> <a href="${escapeHTML(entry.source)}" rel="noopener" data-i18n="game.readRules">Read the rules source</a>.</p>
  </aside>
  <script type="text/plain" id="pq-tree-source">${embedSource(source)}</script>
  <script type="application/json" id="pq-game-meta">${embedJSON(gameMeta(entry, source))}</script>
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
  <h1 data-i18n="notfound.title">Tree not found</h1>
  <p class="lede" data-i18n="notfound.lede">This page is not in the gallery. It may have moved, or the link has a typo.</p>
  <p><a class="button button--primary" href="/" data-i18n="notfound.back">Back to the gallery</a></p>
  <h2 data-i18n="notfound.try">Try one of these</h2>
  <ul class="plain-list">${links}</ul>
</main>`;
  return page({
    title: "Tree not found - Pandaqi Game Trees",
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
