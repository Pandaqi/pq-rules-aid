/**
 * HTML for the gallery. Pure functions: build and tests call them with plain
 * data. Every inserted string goes through one escapeHTML helper.
 */
import { BASE_URL, humanRange, slugify } from "./manifest.mjs";
import { PAGE_LOCALES } from "../../site/app/locales.generated.ts";

const NOTE = "These trees are original summaries, not official rules. Check the official rulebook.";

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  code: '<path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16"/>',
  github: '<path d="M9 19c-4 1.5-4-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h4a5 5 0 0 0 5-5c0-3-4-5-9-5z"/><circle cx="7.5" cy="10" r="1"/><circle cx="9.5" cy="6.5" r="1"/><circle cx="14" cy="6.5" r="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  arrowLeft: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14m0 0-6-6m6 6-6 6"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
};

function icon(name, className = "icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] ?? ""}</svg>`;
}

function languageOptions() {
  return PAGE_LOCALES.map(
    (locale) => `<option value="${escapeHTML(locale.code)}">${escapeHTML(locale.name)}</option>`,
  ).join("\n          ");
}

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
    <a href="/" aria-current="${path === "/" ? "page" : "false"}">${icon("grid")}<span data-i18n="nav.gallery">Gallery</span></a>
    <a href="/#syntax">${icon("code")}<span data-i18n="nav.syntax">Syntax</span></a>
    <a href="https://github.com/Pandaqi/pq-gametrees" rel="noopener">${icon("github")}<span>GitHub</span></a>
    <a href="https://pandaqi.github.io/pq-gametrees/" rel="noopener">${icon("book")}<span data-i18n="nav.docs">Docs</span></a>
    <div class="nav-tools">
      <label class="nav-control">
        ${icon("globe")}
        <select class="nav-select" id="lang-toggle" aria-label="Language" data-i18n-aria-label="language.label">
          ${languageOptions()}
        </select>
      </label>
      <label class="nav-control">
        ${icon("sun")}
        <select class="nav-select" id="theme-toggle" aria-label="Display" data-i18n-aria-label="theme.label">
          <option value="light" data-i18n="theme.light">Light</option>
          <option value="dark" data-i18n="theme.dark">Dark</option>
        </select>
      </label>
    </div>
  </nav>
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
    <span>${icon("search")}<span data-i18n="filter.search">Search</span></span>
    <input id="filter-q" type="search" name="q" autocomplete="off" placeholder="Game, tag or idea" data-i18n-placeholder="filter.placeholder" aria-keyshortcuts="/">
  </label>
  <label class="field">
    <span>${icon("users")}<span data-i18n="filter.players">Players</span></span>
    <select id="filter-players" name="players">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="2">2</option>
      <option value="3">3</option>
      <option value="4">4</option>
      <option value="5+">5+</option>
    </select>
  </label>
  <label class="field">
    <span>${icon("clock")}<span data-i18n="filter.time">Time</span></span>
    <select id="filter-time" name="time">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="under30" data-i18n="filter.under30">Under 30 min</option>
      <option value="30-60" data-i18n="filter.30-60">30–60 min</option>
      <option value="60plus" data-i18n="filter.60plus">60+ min</option>
    </select>
  </label>
  <label class="field">
    <span>${icon("gauge")}<span data-i18n="filter.complexity">Complexity</span></span>
    <select id="filter-complexity" name="complexity">
      <option value="any" data-i18n="filter.any">Any</option>
      <option value="light" data-i18n="filter.light">Light</option>
      <option value="medium" data-i18n="filter.medium">Medium</option>
      <option value="heavy" data-i18n="filter.heavy">Heavy</option>
    </select>
  </label>
  <button class="button button--quiet" id="random-tree" type="button">${icon("shuffle")}<span data-i18n="filter.random">Random tree</span></button>
  <button class="button button--quiet" id="filter-clear" type="button">${icon("close")}<span data-i18n="filter.clear">Clear</span></button>
  <div class="tag-filter" id="tag-filter" role="group" aria-label="Filter by tag" data-i18n-aria-label="filter.tags" hidden></div>
</form>`;
}

function whyBlock() {
  return `<section class="why" aria-labelledby="why-title">
  <div class="why-copy">
    <p class="eyebrow" data-i18n="why.eyebrow">Why a tree</p>
    <h2 id="why-title" data-i18n="why.title">A rulebook explains everything at once. A turn happens one step at a time.</h2>
    <p class="lede" data-i18n="why.lede">A tree gives your table one clear path. No page flipping, no arguments about the order.</p>
  </div>
  <ul class="why-grid">
    <li class="why-card">
      <span class="why-icon">${icon("book")}</span>
      <h3 data-i18n="why.read.title">Read one turn</h3>
      <p data-i18n="why.read.body">Start at the top. Follow the path that matches what happened. Each box is one step.</p>
    </li>
    <li class="why-card">
      <span class="why-icon">${icon("print")}</span>
      <h3 data-i18n="why.print.title">Print one page</h3>
      <p data-i18n="why.print.body">Every tree fits on one sheet. Keep it next to the board and put the phones away.</p>
    </li>
    <li class="why-card">
      <span class="why-icon">${icon("edit")}</span>
      <h3 data-i18n="why.edit.title">Fix and share it</h3>
      <p data-i18n="why.edit.body">Each tree is a plain text file. Change a rule, add a note, or share your own version.</p>
    </li>
  </ul>
  <div class="how">
    <h3 data-i18n="how.title">How to use this site</h3>
    <ol class="how-steps">
      <li><span class="how-number" aria-hidden="true">1</span><span data-i18n="how.pick">Pick a game from the gallery.</span></li>
      <li><span class="how-number" aria-hidden="true">2</span><span data-i18n="how.follow">Walk the tree or read the whole picture.</span></li>
      <li><span class="how-number" aria-hidden="true">3</span><span data-i18n="how.print">Print it and keep it at the table.</span></li>
    </ol>
  </div>
</section>`;
}

function syntaxBlock() {
  return `<section class="syntax" id="syntax" aria-labelledby="syntax-title">
  <div class="section-head">
    <h2 id="syntax-title" data-i18n="syntax.title">Make your own tree</h2>
    <a class="text-link" href="https://pandaqi.github.io/pq-gametrees/guide/getting-started" rel="noopener">${icon("book")}<span data-i18n="syntax.docs">Read the quickstart</span></a>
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
        <a class="button button--primary" href="#gallery">${icon("grid")}<span data-i18n="hero.browse">Browse the trees</span></a>
        <a class="button" href="https://pandaqi.github.io/pq-gametrees/guide/getting-started" rel="noopener">${icon("code")}<span data-i18n="hero.make">Make your own</span></a>
      </div>
      <p class="hero-free">${icon("check")}<span data-i18n="hero.free">Free to print. No account. Seven languages.</span></p>
      <a class="hero-link" id="hero-open" href="${hero ? gameUrl(hero.slug) : "#gallery"}">${icon("play")}<span data-i18n="hero.open">Open this tree</span></a>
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

  ${whyBlock()}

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
    title: "Pandaqi Game Trees — friendly decision trees",
    description:
      "Friendly, printable decision trees for board games. Read one turn, print it, and play tonight. Free and open source.",
    path: "/",
    content,
    bodyClass: "page-home",
  });
}

/** Both language sources and the small metadata a page needs to switch live. */
function gameMeta(entry, source) {
  const files = { en: entry.file };
  const i18n = {
    en: {
      title: entry.title,
      description: entry.description || `${entry.title}: a decision tree for one turn.`,
      tags: entry.tags,
      format: entry.format,
    },
  };
  for (const [lang, variant] of Object.entries(entry.variants ?? {})) {
    if (variant.file) files[lang] = variant.file;
    i18n[lang] = {
      title: variant.title,
      description: variant.description || `${variant.title}: a decision tree for one turn.`,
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
    files,
    i18n,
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
        ? `<a class="pager-link" href="${gameUrl(prev.slug)}">${icon("arrowLeft")}<span><span class="pager-kicker" data-i18n="game.prev">Previous</span>${escapeHTML(prev.title)}</span></a>`
        : `<span></span>`
    }
    ${
      next
        ? `<a class="pager-link pager-link--next" href="${gameUrl(next.slug)}"><span><span class="pager-kicker" data-i18n="game.next">Next</span>${escapeHTML(next.title)}</span>${icon("arrowRight")}</a>`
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
        <li>${icon("users")}<span class="meta-label" data-i18n="game.players">Players</span> ${escapeHTML(humanRange(entry.players))}</li>
        <li>${icon("clock")}<span class="meta-label" data-i18n="game.time">Time</span> ${escapeHTML(humanRange(entry.time))} <span data-i18n="game.min">min</span></li>
        <li>${icon("gauge")}<span class="meta-label" data-i18n="game.complexity">Complexity</span> <span id="pq-game-complexity">${escapeHTML(titleCase(entry.complexity))}</span></li>
        <li>${icon("code")}<span class="meta-label" data-i18n="game.syntax">Syntax</span> <span id="pq-game-syntax">${escapeHTML(syntax)}</span></li>
      </ul>
      <p class="tags" id="pq-game-tags">${entry.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join(" ")}</p>
    </div>
    <div class="game-actions">
      <button class="button button--primary" id="play-tree" type="button">${icon("play")}<span data-i18n="game.play">Play</span></button>
      <button class="button button--accent" id="print-tree" type="button">${icon("print")}<span data-i18n="game.print">Print</span></button>
      <button class="button button--accent" id="save-tree" type="button">${icon("image")}<span data-i18n="game.save">Save image</span></button>
      <button class="button" id="edit-tree" type="button">${icon("edit")}<span data-i18n="game.edit">Edit</span></button>
      <button class="button" id="detail-tree" type="button">${icon("expand")}<span data-i18n="game.brief">Show the full tree</span></button>
      <label class="theme-picker">
        ${icon("palette")}
        <span data-i18n="game.theme">Theme</span>
        <select id="tree-theme" aria-label="Theme" data-i18n-aria-label="game.theme">
          <option value="pandaqi" data-i18n="theme.pandaqi">Pandaqi</option>
          <option value="playful" data-i18n="theme.playful">Playful</option>
        </select>
      </label>
      <a class="button" id="download-tree" href="${escapeHTML(fileUrl)}" download>${icon("download")}<span>${escapeHTML(downloadLabel)}</span></a>
    </div>
  </header>
  <p class="status" id="pq-game-status" role="status" aria-live="polite"></p>
  <p class="tree-hint tree-hint--read" data-i18n="game.readHint">Click any step for details. Use Play to follow one path.</p>
  <p class="tree-hint" id="pq-tree-hint">This is the short version. Open the full tree for every step.</p>
  <p class="tree-hint tree-hint--note" id="pq-tree-lang-note" hidden data-i18n="game.englishOnly">This tree is not translated yet. You see the English version.</p>
  <div id="pq-game" class="game-tree"></div>
  <noscript>
    <p class="notice"><span data-i18n="game.nojs">JavaScript draws the tree. You can still</span> <a href="${escapeHTML(fileUrl)}" download>download the source file</a> and read it as text.</p>
  </noscript>
  <details class="source-block">
    <summary>${icon("code")}<span data-i18n="game.source">View the tree source</span> <span class="badge">${escapeHTML(syntax)}</span></summary>
    <div class="source-actions">
      <button class="button button--quiet" id="copy-source" type="button">${icon("copy")}<span data-i18n="game.copy">Copy text</span></button>
      <a class="text-link" id="source-download" href="${escapeHTML(fileUrl)}" download>${icon("download")}<span>${escapeHTML(downloadLabel)}</span></a>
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
