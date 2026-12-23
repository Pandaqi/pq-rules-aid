/** Shared HTML shell, icons and escaping for the gallery pages. */
import { BASE_URL, humanRange } from "../manifest.mjs";
import { PAGE_LOCALES } from "../../../site/app/locales.generated.ts";
import { treeBannerSvg } from "../../../site/app/ui/cover-banner.ts";

export const NOTE = "These trees are original summaries, not official rules. Check the official rulebook.";

export const ICONS = {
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
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
  feedback: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
};

export function icon(name, className = "icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] ?? ""}</svg>`;
}

/** A small tree drawing used when a game has no cover or the remote image fails. */
export function treeBanner(className = "tree-banner") {
  return treeBannerSvg(className);
}

/** A cover thumbnail with the tree banner as its no-script fallback. */
export function coverThumb(cover, className = "cover-thumb") {
  const inner = cover
    ? `<img src="${escapeHTML(cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-cover-fallback>`
    : treeBanner();
  return `<span class="${className}" data-cover-wrap>${inner}</span>`;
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

/** One line a person can read on the card and the game page. */
export function summaryLine(entry) {
  return `${humanRange(entry.players)} players · ${humanRange(entry.time)} min · ${titleCase(entry.complexity)}`;
}

export function page({ title, description, path, content, bodyClass = "", head = "", image = "" }) {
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
<meta property="og:site_name" content="Pandaqi Rules Aid">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:url" content="${escapeHTML(canonical)}">
<meta property="og:image" content="${escapeHTML(image || `${BASE_URL}/og.svg`)}">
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
  <a class="wordmark" href="/"><img class="wordmark-mark" src="/favicon.svg" alt="" width="36" height="36"> <span>Rules&nbsp;Aid</span></a>
  <nav class="site-nav" aria-label="Site">
    <a href="/" aria-current="${path === "/" ? "page" : "false"}">${icon("grid")}<span data-i18n="nav.gallery">Gallery</span></a>
    <a href="/#syntax">${icon("code")}<span data-i18n="nav.syntax">Syntax</span></a>
    <a href="https://github.com/Pandaqi/pq-rules-aid" rel="noopener">${icon("github")}<span>GitHub</span></a>
    <a href="https://pandaqi.github.io/pq-rules-aid/" rel="noopener">${icon("book")}<span data-i18n="nav.docs">Docs</span></a>
    <a href="mailto:harmonize@pandaqi.com?subject=Rules%20Aid%20feedback" data-feedback-open>${icon("feedback")}<span data-i18n="nav.feedback">Feedback</span></a>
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
    <a href="https://github.com/Pandaqi/pq-rules-aid" rel="noopener">GitHub</a>
    <a href="${BASE_URL}/sitemap.xml" data-i18n="footer.sitemap">Sitemap</a>
    <a href="mailto:harmonize@pandaqi.com?subject=Rules%20Aid%20feedback" data-feedback-open data-i18n="nav.feedback">Feedback</a>
    <span>MIT</span>
  </nav>
  <p data-i18n="footer.note">${escapeHTML(NOTE)}</p>
</footer>
${feedbackDialog()}
<script type="module" src="/app.js"></script>
</body>
</html>`;
}

function feedbackDialog() {
  return `<dialog class="feedback-dialog" id="feedback-dialog" aria-labelledby="feedback-title">
  <div class="feedback-card">
    <button class="feedback-close" type="button" data-feedback-close aria-label="Close" data-i18n-aria-label="feedback.close">×</button>
    <h2 id="feedback-title" data-i18n="feedback.title">Help improve Rules Aid</h2>
    <p class="feedback-lede" data-i18n="feedback.lede">Found a wrong rule, a bad translation, or a missing game? Tell us. No GitHub account needed.</p>
    <label class="feedback-field">
      <span data-i18n="feedback.kind">What is this about?</span>
      <select id="feedback-kind">
        <option value="problem" data-i18n="feedback.kind.problem">Wrong or unclear rule</option>
        <option value="translation" data-i18n="feedback.kind.translation">Mistranslation</option>
        <option value="game" data-i18n="feedback.kind.game">Game request</option>
        <option value="other" data-i18n="feedback.kind.other">Something else</option>
      </select>
    </label>
    <label class="feedback-field">
      <span data-i18n="feedback.message">Your message</span>
      <textarea id="feedback-message" rows="5" required placeholder="Tell us what is wrong or what game you want. Add details that help us find it." data-i18n-placeholder="feedback.placeholder"></textarea>
    </label>
    <p class="feedback-context" data-i18n="feedback.context">This page, the current language and the tree title are added to your message.</p>
    <p class="feedback-status" id="feedback-status" role="status" aria-live="polite"></p>
    <div class="feedback-actions">
      <button class="button button--primary" id="feedback-send" type="button" data-i18n="feedback.send">Send by email</button>
      <button class="button" id="feedback-copy" type="button" data-i18n="feedback.copy">Copy message</button>
      <a class="button" id="feedback-github" href="https://github.com/Pandaqi/pq-rules-aid/issues/new" target="_blank" rel="noopener" data-i18n="feedback.github">Open a GitHub issue</a>
    </div>
    <p class="feedback-note" data-i18n="feedback.emailNote">This opens your email app. You can also write to harmonize@pandaqi.com directly.</p>
  </div>
</dialog>`;
}
