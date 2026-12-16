/** The home page: hero, why, gallery filters, syntax block. */
import {
  embedJSON,
  embedSource,
  escapeHTML,
  gameUrl,
  icon,
  NOTE,
  page,
  summaryLine,
} from "./page.mjs";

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
  <button class="button button--quiet" id="filter-favorites" type="button" aria-pressed="false">${icon("star")}<span data-i18n="filter.favorites">Favorites</span><span class="badge" id="favorites-count" hidden>0</span></button>
  <button class="button button--quiet" id="random-tree" type="button">${icon("shuffle")}<span data-i18n="filter.random">Random tree</span></button>
  <button class="button button--quiet" id="filter-clear" type="button">${icon("close")}<span data-i18n="filter.clear">Clear</span></button>
  <div class="tag-filter" id="tag-filter" role="group" aria-label="Filter by tag" data-i18n-aria-label="filter.tags" hidden></div>
</form>`;
}

function recentBlock() {
  return `<section class="recent" id="recent" aria-labelledby="recent-title" hidden>
  <div class="section-head">
    <h2 id="recent-title" data-i18n="recent.title">Recently viewed</h2>
    <button class="text-link" id="recent-clear" type="button" data-i18n="recent.clear">Clear</button>
  </div>
  <div class="recent-list" id="recent-list"></div>
</section>`;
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
    <a class="text-link" href="https://pandaqi.github.io/pq-rules-aid/guide/getting-started" rel="noopener">${icon("book")}<span data-i18n="syntax.docs">Read the quickstart</span></a>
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
        <a class="button" href="https://pandaqi.github.io/pq-rules-aid/guide/getting-started" rel="noopener">${icon("code")}<span data-i18n="hero.make">Make your own</span></a>
      </div>
      <p class="hero-free">${icon("check")}<span data-i18n="hero.free">Free to print. No account. Fourteen languages.</span></p>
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

  ${recentBlock()}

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
    title: "Pandaqi Rules Aid - friendly decision trees",
    description:
      "Friendly, printable decision trees for board games. Read one turn, print it, and play tonight. Free and open source.",
    path: "/",
    content,
    bodyClass: "page-home",
  });
}

export { NOTE };
