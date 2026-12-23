/** One game page: tree, actions, source, pager and related trees. */
import { humanRange, slugify } from "../manifest.mjs";
import {
  canonicalFor,
  coverThumb,
  embedJSON,
  embedSource,
  escapeHTML,
  gameUrl,
  icon,
  NOTE,
  page,
  summaryLine,
  titleCase,
  treeBanner,
} from "./page.mjs";

/** Pick the closest trees by shared tags; title order breaks ties. */
export function relatedFor(entries, entry, limit = 3) {
  const tags = new Set(entry.tags.map((tag) => tag.toLowerCase()));
  return entries
    .filter((other) => other.slug !== entry.slug)
    .map((other) => ({
      entry: other,
      shared: other.tags.filter((tag) => tags.has(tag.toLowerCase())).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map((item) => item.entry);
}

/** Both language sources and the small metadata a page needs to switch live. */
function gameMeta(entry, source, related) {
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
    cover: entry.cover || "",
    direction: entry.direction,
    players: entry.players,
    time: entry.time,
    complexity: entry.complexity,
    files,
    i18n,
    related: related.map((item) => {
      const titles = { en: item.title };
      for (const [lang, variant] of Object.entries(item.variants ?? {})) {
        titles[lang] = variant.title;
      }
      return { slug: item.slug, titles, cover: item.cover || "" };
    }),
  };
}

function relatedSection(related) {
  if (!related.length) return "";
  return `<section class="related" aria-labelledby="related-title">
  <div class="section-head">
    <h2 id="related-title" data-i18n="game.related">More trees like this</h2>
  </div>
  <div class="related-grid">
    ${related
      .map(
        (item) =>
          `<a class="related-card" href="${gameUrl(item.slug)}" data-related-slug="${escapeHTML(item.slug)}" data-related-cover="${escapeHTML(item.cover || "")}">${coverThumb(item.cover)}<span class="related-title">${escapeHTML(item.title)}</span><span class="related-meta"><span data-i18n="game.players">Players</span> ${escapeHTML(humanRange(item.players))} · <span data-i18n="game.time">Time</span> ${escapeHTML(humanRange(item.time))} <span data-i18n="game.min">min</span></span></a>`,
      )
      .join("\n    ")}
  </div>
</section>`;
}

export function renderGamePage({ entry, source, prev, next, related = [] }) {
  const syntax = titleCase(entry.format);
  const fileUrl = `/trees/${encodeURIComponent(entry.file)}`;
  const downloadLabel = `Download .${entry.file.endsWith(".md") ? "ruletree.md" : "ruletree"}`;
  const headingNote =
    entry.format === "headings"
      ? `<p class="muted" data-i18n="game.headingNote">This tree uses Markdown headings. The same graph would work as an outline.</p>`
      : "";
  const pager = `<nav class="pager" aria-label="More trees" data-i18n-aria-label="game.more">
    ${
      prev
        ? `<a class="pager-link" href="${gameUrl(prev.slug)}">${icon("arrowLeft")}${coverThumb(prev.cover)}<span><span class="pager-kicker" data-i18n="game.prev">Previous</span>${escapeHTML(prev.title)}</span></a>`
        : `<span></span>`
    }
    ${
      next
        ? `<a class="pager-link pager-link--next" href="${gameUrl(next.slug)}"><span><span class="pager-kicker" data-i18n="game.next">Next</span>${escapeHTML(next.title)}</span>${coverThumb(next.cover)}${icon("arrowRight")}</a>`
        : `<span></span>`
    }
  </nav>`;
  const content = `<main id="main">
  <div class="print-header">
    <p class="eyebrow">Pandaqi Rules Aid</p>
    <h1 id="print-title">${escapeHTML(entry.title)}</h1>
    <p id="print-summary">${escapeHTML(summaryLine(entry))}</p>
    <p id="print-version"></p>
    <p class="print-url">${escapeHTML(canonicalFor(`/${slugify(entry.slug)}/`))}</p>
    <p class="print-note" data-i18n="footer.note">${escapeHTML(NOTE)}</p>
  </div>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="/" data-i18n="game.gallery">Gallery</a><span aria-hidden="true">/</span><span aria-current="page" id="pq-game-crumb">${escapeHTML(entry.title)}</span>
  </nav>
  <header class="game-head">
    <div class="game-cover" data-cover-wrap>
      ${
        entry.cover
          ? `<img id="pq-game-cover-img" class="game-cover-img" src="${escapeHTML(entry.cover)}" alt="${escapeHTML(`Cover of ${entry.title}`)}" loading="eager" decoding="async" referrerpolicy="no-referrer" data-cover-img>`
          : treeBanner()
      }
    </div>
    <div class="game-intro">
      <h1 id="pq-game-title">${escapeHTML(entry.title)}</h1>
      <ul class="meta-row">
        <li>${icon("users")}<span class="meta-label" data-i18n="game.players">Players</span> ${escapeHTML(humanRange(entry.players))}</li>
        <li>${icon("clock")}<span class="meta-label" data-i18n="game.time">Time</span> ${escapeHTML(humanRange(entry.time))} <span data-i18n="game.min">min</span></li>
        <li>${icon("gauge")}<span class="meta-label" data-i18n="game.complexity">Complexity</span> <span id="pq-game-complexity">${escapeHTML(titleCase(entry.complexity))}</span></li>
      </ul>
      <p class="tags" id="pq-game-tags">${entry.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join(" ")}</p>
    </div>
    <div class="game-actions">
      <button class="button button--primary" id="play-tree" type="button">${icon("play")}<span data-i18n="game.play">Play</span></button>
      <button class="button" id="print-tree" type="button">${icon("print")}<span data-i18n="game.print">Print</span></button>
      <details class="action-menu" id="game-menu">
        <summary class="button"><span aria-hidden="true">⋯</span><span data-i18n="game.options">Options</span></summary>
        <div class="action-list">
          <button class="action-item" id="save-tree" type="button">${icon("image")}<span data-i18n="game.save">Save image</span></button>
          <button class="action-item" id="edit-tree" type="button">${icon("edit")}<span data-i18n="game.edit">Edit</span></button>
          <a class="action-item" id="download-tree" href="${escapeHTML(fileUrl)}" download>${icon("download")}<span>${escapeHTML(downloadLabel)}</span></a>
        </div>
      </details>
    </div>
  </header>
  <p class="status" id="pq-game-status" role="status" aria-live="polite"></p>
  <div class="tree-bar" id="tree-bar" hidden>
    <div class="detail-switch" role="group" aria-label="Detail" data-i18n-aria-label="game.detail">
      <button type="button" id="detail-brief" data-level="brief" aria-pressed="true"><span data-i18n="game.short">Short</span> <span class="detail-count"></span></button>
      <button type="button" id="detail-medium" data-level="medium" aria-pressed="false" hidden><span data-i18n="game.medium">Medium</span> <span class="detail-count"></span></button>
      <button type="button" id="detail-full" aria-pressed="false"><span data-i18n="game.whole">Full tree</span> <span class="detail-count"></span></button>
    </div>
    <p class="tree-hint" data-i18n="game.readHint">Tap a step for details.</p>
  </div>
  <p class="tree-hint tree-hint--note" id="pq-tree-lang-note" hidden data-i18n="game.englishOnly">This tree is not translated yet. You see the English version.</p>
  <div id="pq-game" class="rules-aid"></div>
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
  ${relatedSection(related)}
  <dialog class="print-dialog" id="print-dialog" aria-labelledby="print-dialog-title">
    <form method="dialog">
      <h2 id="print-dialog-title" data-i18n="print.title">What do you want to print?</h2>
      <label class="print-choice">
        <input type="radio" name="detail" value="full" checked>
        <span><strong><span data-i18n="game.whole">Full tree</span> <span class="detail-count" data-count="full"></span></strong><span data-i18n="print.fullNote">Every step. Best to keep next to the board.</span></span>
      </label>
      <label class="print-choice" data-level="medium" hidden>
        <input type="radio" name="detail" value="medium">
        <span><strong><span data-i18n="game.medium">Medium</span> <span class="detail-count" data-count="medium"></span></strong></span>
      </label>
      <label class="print-choice" data-level="brief">
        <input type="radio" name="detail" value="brief">
        <span><strong><span data-i18n="game.short">Short</span> <span class="detail-count" data-count="brief"></span></strong><span data-i18n="print.briefNote">Only the main steps. Good for a first game.</span></span>
      </label>
      <div class="print-buttons">
        <button class="button" value="cancel" data-i18n="print.cancel">Cancel</button>
        <button class="button button--primary" value="print">${icon("print")}<span data-i18n="game.print">Print</span></button>
      </div>
    </form>
  </dialog>
  <aside class="rules-note">
    <p><strong data-i18n="game.notOfficial">Not official rules.</strong> <span data-i18n="game.notOfficialBody">This tree is an original summary to help you play.</span> <a href="${escapeHTML(entry.source)}" rel="noopener" data-i18n="game.readRules">Read the rules source</a>. <a class="text-link" href="mailto:harmonize@pandaqi.com?subject=${encodeURIComponent(`Rules Aid feedback: ${entry.title}`)}" data-feedback-open data-feedback-tree="${escapeHTML(entry.title)}"><span data-i18n="feedback.open">Report a problem</span></a></p>
  </aside>
  <script type="text/plain" id="pq-tree-source">${embedSource(source)}</script>
  <script type="application/json" id="pq-game-meta">${embedJSON(gameMeta(entry, source, related))}</script>
</main>`;
  return page({
    title: `${entry.title} - Pandaqi Rules Aid`,
    description: `${entry.title}: a one-turn decision tree for ${humanRange(entry.players)} players, about ${humanRange(entry.time)} minutes.`,
    path: `/${slugify(entry.slug)}/`,
    content,
    bodyClass: "page-game",
    image: entry.cover || "",
  });
}

export { relatedSection };
