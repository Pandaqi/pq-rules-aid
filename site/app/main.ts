/**
 * Gallery app. One bundle for the index and the game pages.
 *
 * It reads data the build wrote into the page, mounts the library, and keeps
 * all state local. No network except for the template files it previews.
 */
import { GameTree } from "../../src/index";
import type { Direction } from "../../src/core";
import { applyStaticLanguage, getLang, onLanguage, setLang, t, type Lang } from "./i18n";

let lang: Lang = "en";

interface GalleryVariant {
  file: string;
  title: string;
  description: string;
  tags: string[];
  text: string;
}

interface GalleryGame {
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
  variants?: Record<string, GalleryVariant>;
  locales?: string[];
}

interface GalleryData {
  games: GalleryGame[];
  heroSlug: string;
}

interface GameText {
  title: string;
  description: string;
  tags: string[];
  format: string;
}

interface GameMeta {
  slug: string;
  file: string;
  direction: string;
  players: string;
  time: string;
  complexity: string;
  texts: Record<string, string>;
  files: Record<string, string>;
  i18n: Record<string, GameText>;
  lang: string;
}

interface EditorHandle {
  enable?: () => void;
  disable?: () => void;
  destroy?: () => void;
}

interface EditorModule {
  enableEditing?: (tree: GameTree, options?: Record<string, unknown>) => EditorHandle;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function textOf<T extends HTMLElement = HTMLElement>(id: string): string {
  return byId<T>(id)?.textContent ?? "";
}

function readJSON<T>(id: string): T | undefined {
  const element = document.getElementById(id);
  if (!element?.textContent) return undefined;
  try {
    return JSON.parse(element.textContent) as T;
  } catch {
    return undefined;
  }
}

/** Undo the build's `</script` guard. */
function decodeSource(text: string): string {
  return text.replace(/<\\\/script/gi, "</script").replace(/<\\!--/g, "<!--");
}

function rangeOf(value: string): { min: number; max: number } {
  const [low, high] = value.split("-").map(Number);
  return { min: low, max: Number.isFinite(high) ? high : low };
}

function humanRange(value: string): string {
  const { min, max } = rangeOf(value);
  return min === max ? String(min) : `${min}–${max}`;
}

function titleCase(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

const TITLE_SUFFIX: Record<string, string> = {
  turn: "één beurt",
  round: "één ronde",
  trick: "één slag",
  deal: "één deal",
  mission: "één missie",
  word: "één woord",
  visit: "één beurt",
  room: "één kamer",
  game: "één spel",
  race: "één race",
  card: "één kaart",
  offer: "één bod",
  proposal: "één voorstel",
  action: "één actie",
};

/** The title after the colon is generic, so it can be Dutch without a full tree translation. */
function localizedTitleFor(locale: string, title: string): string {
  if (locale !== "nl") return title;
  return title.replace(/: one ([a-z]+)$/i, (match, word: string) => {
    const suffix = TITLE_SUFFIX[word.toLowerCase()];
    return suffix ? `: ${suffix}` : match;
  });
}

function localizedTitle(title: string): string {
  return localizedTitleFor(lang, title);
}

function localized(game: GalleryGame): GalleryGame {
  const variant = game.variants?.[lang];
  if (variant) return { ...game, title: variant.title, tags: variant.tags ?? game.tags };
  return { ...game, title: localizedTitle(game.title) };
}

function complexityLabel(value: string): string {
  return t(lang, `filter.${value}`);
}

function rangeLabel(game: GalleryGame): string {
  return `${humanRange(game.players)} ${t(lang, "filter.players").toLowerCase()} · ${humanRange(game.time)} ${t(lang, "game.min")} · ${complexityLabel(game.complexity)}`;
}

function setMetaDescription(text: string): void {
  document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute("content", text);
}

// ---- theme ----------------------------------------------------------------

const THEME_KEY = "pq-gallery:display";

function currentTheme(): "light" | "dark" {
  const stored = document.documentElement.dataset.displayMode;
  return stored === "dark" ? "dark" : "light";
}

function applyTheme(mode: "light" | "dark"): void {
  document.documentElement.dataset.displayMode = mode;
  const toggle = byId<HTMLButtonElement>("theme-toggle");
  if (!toggle) return;
  toggle.setAttribute("aria-pressed", String(mode === "dark"));
  toggle.textContent = t(lang, mode === "dark" ? "theme.light" : "theme.dark");
}

function initTheme(): void {
  const toggle = byId<HTMLButtonElement>("theme-toggle");
  applyTheme(currentTheme());
  toggle?.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
  });
}

// ---- lazy tree previews ---------------------------------------------------

let observer: IntersectionObserver | undefined;

async function mountPreview(host: HTMLElement, game: GalleryGame): Promise<void> {
  if (host.dataset.previewMounted) return;
  host.dataset.previewMounted = "1";
  if (host.closest("[inert]")) return;
  try {
    let text = game.variants?.[lang]?.text;
    if (!text) {
      const response = await fetch(`/trees/${encodeURIComponent(game.file)}`);
      if (!response.ok) return;
      text = await response.text();
    }
    new GameTree(host, {
      text,
      theme: "pandaqi",
      direction: game.direction as Direction,
      locale: lang,
      brief: true,
      toolbar: false,
      settings: false,
      persist: false,
      height: "168px",
      silentErrors: true,
    });
    host.inert = true;
  } catch {
    // A preview is decoration. A missing one must not break the card.
  }
}

function watchPreviews(hosts: HTMLElement[], games: GalleryGame[]): void {
  observer?.disconnect();
  const byFile = new Map(games.map((game) => [game.slug, game]));
  const mount = (host: HTMLElement): void => {
    const game = byFile.get(host.dataset.slug ?? "");
    if (game) void mountPreview(host, game);
  };
  if (typeof IntersectionObserver === "undefined") {
    for (const host of hosts) mount(host);
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        mount(entry.target as HTMLElement);
      }
    },
    { rootMargin: "300px 0px" },
  );
  for (const host of hosts) observer.observe(host);
}

// ---- index ----------------------------------------------------------------

interface FilterState {
  q: string;
  players: string;
  time: string;
  complexity: string;
}

const EMPTY_FILTERS: FilterState = { q: "", players: "any", time: "any", complexity: "any" };

function matchesPlayers(value: string, filter: string): boolean {
  if (filter === "any") return true;
  const { min, max } = rangeOf(value);
  if (filter === "5+") return max >= 5;
  const wanted = Number(filter);
  return Number.isFinite(wanted) && min <= wanted && wanted <= max;
}

function matchesTime(value: string, filter: string): boolean {
  if (filter === "any") return true;
  const { min, max } = rangeOf(value);
  if (filter === "under30") return max < 30;
  if (filter === "30-60") return min <= 60 && max >= 30;
  if (filter === "60plus") return max > 60;
  return true;
}

function matches(game: GalleryGame, filters: FilterState): boolean {
  const query = filters.q.trim().toLowerCase();
  if (query) {
    const haystack = `${game.title} ${game.tags.join(" ")} ${game.slug}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (!matchesPlayers(game.players, filters.players)) return false;
  if (!matchesTime(game.time, filters.time)) return false;
  if (filters.complexity !== "any" && game.complexity !== filters.complexity) return false;
  return true;
}

function cardElement(game: GalleryGame): HTMLElement {
  const article = document.createElement("article");
  article.className = "card";
  article.dataset.slug = game.slug;

  const link = document.createElement("a");
  link.className = "card-link";
  link.href = `/${game.slug}/`;

  const preview = document.createElement("div");
  preview.className = "card-preview";
  preview.dataset.slug = game.slug;
  preview.setAttribute("aria-hidden", "true");

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = game.title;

  const meta = document.createElement("p");
  meta.className = "card-meta";
  meta.textContent = rangeLabel(game);

  const cta = document.createElement("span");
  cta.className = "card-cta";
  cta.textContent = t(lang, "card.view");

  body.append(title, meta, cta);
  link.append(preview, body);
  article.append(link);
  return article;
}

function initIndex(): void {
  const data = readJSON<GalleryData>("pq-gallery-data");
  const grid = byId("gallery-grid");
  if (!data || !grid) return;

  const games = data.games;
  const search = byId<HTMLInputElement>("filter-q");
  const players = byId<HTMLSelectElement>("filter-players");
  const time = byId<HTMLSelectElement>("filter-time");
  const complexity = byId<HTMLSelectElement>("filter-complexity");
  const count = byId("result-count");
  const empty = byId("gallery-empty");
  const form = byId<HTMLFormElement>("gallery-filters");

  const readFilters = (): FilterState => ({
    q: search?.value ?? "",
    players: players?.value ?? "any",
    time: time?.value ?? "any",
    complexity: complexity?.value ?? "any",
  });

  const writeURL = (filters: FilterState): void => {
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set("q", filters.q.trim());
    if (filters.players !== "any") params.set("players", filters.players);
    if (filters.time !== "any") params.set("time", filters.time);
    if (filters.complexity !== "any") params.set("complexity", filters.complexity);
    if (lang !== "en") params.set("lang", lang);
    const query = params.toString();
    history.replaceState(null, "", query ? `?${query}` : location.pathname);
  };

  const render = (): void => {
    const filters = readFilters();
    const visible = games.map(localized).filter((game) => matches(game, filters));
    grid.replaceChildren(...visible.map(cardElement));
    const countKey = visible.length === 1 ? "gallery.count.one" : "gallery.count.many";
    if (count) count.textContent = t(lang, countKey, { count: visible.length });
    if (empty) empty.hidden = visible.length > 0;
    writeURL(filters);
    watchPreviews(
      [...grid.querySelectorAll<HTMLElement>(".card-preview")],
      visible,
    );
  };

  const applyFromURL = (): void => {
    const params = new URLSearchParams(location.search);
    if (search) search.value = params.get("q") ?? "";
    if (players) players.value = params.get("players") ?? "any";
    if (time) time.value = params.get("time") ?? "any";
    if (complexity) complexity.value = params.get("complexity") ?? "any";
  };

  const reset = (): void => {
    if (search) search.value = "";
    if (players) players.value = "any";
    if (time) time.value = "any";
    if (complexity) complexity.value = "any";
    render();
    search?.focus();
  };

  applyFromURL();
  render();

  let timer: number | undefined;
  search?.addEventListener("input", () => {
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(render, 120);
  });
  for (const select of [players, time, complexity]) {
    select?.addEventListener("change", render);
  }
  form?.addEventListener("submit", (event) => event.preventDefault());
  byId("filter-clear")?.addEventListener("click", reset);
  byId("empty-clear")?.addEventListener("click", reset);
  onLanguage((next) => {
    lang = next;
    render();
  });
}

let heroTree: GameTree | undefined;

function initHero(): void {
  const host = byId("pq-hero");
  const source = textOf<HTMLScriptElement>("pq-hero-source");
  if (!host || !source.trim()) return;
  try {
    const data = readJSON<GalleryData>("pq-gallery-data");
    const hero = data?.games.find((game) => game.slug === data.heroSlug);
    const base = decodeSource(source);
    const texts: Record<string, string> = { en: base };
    for (const [key, variant] of Object.entries(hero?.variants ?? {})) {
      if (variant.text) texts[key] = variant.text;
    }
    heroTree = new GameTree(host, {
      text: texts[lang] ?? base,
      texts,
      locale: lang,
      theme: "pandaqi",
      brief: true,
      toolbar: false,
      settings: false,
      persist: false,
      height: "22rem",
      silentErrors: true,
    });
    host.inert = true;
  } catch {
    // The hero is decoration; the gallery grid is the product.
  }
}

function applyPageMeta(): void {
  if (document.body.classList.contains("page-home")) {
    document.title = t(lang, "meta.title");
    setMetaDescription(t(lang, "meta.description"));
  } else if (document.body.classList.contains("page-404")) {
    document.title = t(lang, "notfound.meta");
    setMetaDescription(t(lang, "notfound.description"));
  }
}

// ---- game page ------------------------------------------------------------

function mountGame(): void {
  const host = byId("pq-game");
  const source = decodeSource(textOf<HTMLScriptElement>("pq-tree-source"));
  if (!host || !source.trim()) return;

  const meta = readJSON<GameMeta>("pq-game-meta");
  const texts: Record<string, string> = { ...(meta?.texts ?? {}) };
  if (!texts.en) texts.en = source;
  const files: Record<string, string> = { ...(meta?.files ?? {}) };
  if (!files.en) files.en = meta?.file ?? "";
  const activeText = (): string => texts[lang] ?? texts.en ?? source;
  const activeFile = (): string => files[lang] ?? files.en ?? "";
  const baseTitle = byId("pq-game-title")?.textContent?.trim() ?? "";
  const tree = new GameTree(host, {
    text: activeText(),
    texts,
    locale: lang,
    theme: "pandaqi",
    direction: (window.matchMedia("(max-width: 720px)").matches
      ? "right"
      : (meta?.direction ?? "down")) as Direction,
    height: "70vh",
    brief: true,
    persist: false,
  });

  const status = byId("pq-game-status");
  const say = (message: string): void => {
    if (status) status.textContent = message;
  };
  const detail = byId<HTMLButtonElement>("detail-tree");
  const hint = byId<HTMLElement>("pq-tree-hint");
  const sourceText = byId<HTMLPreElement>("pq-source-text");
  const edit = byId<HTMLButtonElement>("edit-tree");
  let stopEditing: (() => void) | undefined;

  const syncDetail = (): void => {
    if (detail) detail.textContent = t(lang, tree.isBrief ? "game.brief" : "game.full");
    if (hint) hint.hidden = !tree.isBrief;
  };

  const syncSource = (): void => {
    const file = activeFile();
    const ext = file.endsWith(".md") ? "gametree.md" : "gametree";
    const href = file ? `/trees/${encodeURIComponent(file)}` : "#";
    for (const id of ["download-tree", "source-download"]) {
      const link = byId<HTMLAnchorElement>(id);
      if (!link) continue;
      link.href = href;
      link.textContent = t(lang, "game.download", { ext });
    }
    if (sourceText) sourceText.textContent = activeText();
  };

  const applyLanguage = (next: Lang): void => {
    const info =
      meta?.i18n?.[next] ??
      meta?.i18n?.en ?? {
        title: baseTitle,
        description: t(next, "meta.description"),
        tags: [],
        format: "outline",
      };
    const hasTranslation = !!meta?.i18n?.[next];
    const title = hasTranslation ? info.title || baseTitle : localizedTitleFor(next, baseTitle);
    const titleNode = byId("pq-game-title");
    if (titleNode) titleNode.textContent = title;
    const crumb = byId("pq-game-crumb");
    if (crumb) crumb.textContent = title;
    const printTitle = byId("print-title");
    if (printTitle) printTitle.textContent = title;
    const printSummary = byId("print-summary");
    if (printSummary && meta) {
      printSummary.textContent = `${humanRange(meta.players)} ${t(next, "filter.players").toLowerCase()} · ${humanRange(meta.time)} ${t(next, "game.min")} · ${t(next, `filter.${meta.complexity}`)}`;
    }
    document.title = `${title} - Pandaqi Game Trees`;
    setMetaDescription(info.description);
    const format = t(next, `game.format.${info.format || "outline"}`);
    const eyebrow = byId("pq-game-eyebrow");
    if (eyebrow) eyebrow.textContent = t(next, "game.eyebrow", { format });
    const complexity = byId("pq-game-complexity");
    if (complexity && meta?.complexity) complexity.textContent = t(next, `filter.${meta.complexity}`);
    const syntax = byId("pq-game-syntax");
    if (syntax) syntax.textContent = format;
    const tags = byId("pq-game-tags");
    if (tags) {
      tags.replaceChildren(
        ...(info.tags ?? []).map((tag: string) => {
          const span = document.createElement("span");
          span.className = "tag";
          span.textContent = tag;
          return span;
        }),
      );
    }
    const langNote = byId("pq-tree-lang-note");
    if (langNote) langNote.hidden = next === "en" || !!texts[next];
    syncDetail();
    syncSource();
    if (edit) edit.textContent = t(next, stopEditing ? "game.done" : "game.edit");
  };

  syncSource();
  applyLanguage(lang);

  detail?.addEventListener("click", () => {
    tree.setBrief(!tree.isBrief);
    syncDetail();
    say(tree.isBrief ? t(lang, "game.shortHint") : "");
  });

  byId<HTMLButtonElement>("play-tree")?.addEventListener("click", () => {
    if (tree.isBrief) {
      tree.setBrief(false);
      syncDetail();
    }
    tree.play();
    say(t(lang, "status.walk"));
  });

  byId<HTMLButtonElement>("print-tree")?.addEventListener("click", () => {
    tree.print();
    say(t(lang, "status.print"));
  });

  byId<HTMLButtonElement>("copy-source")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(activeText());
      say(t(lang, "status.copied"));
    } catch {
      say(t(lang, "status.copyFailed"));
    }
  });

  const endEditing = (): void => {
    stopEditing?.();
    stopEditing = undefined;
    document.body.classList.remove("is-editing");
    if (edit) edit.textContent = t(lang, "game.edit");
    say(t(lang, "status.editing"));
  };

  edit?.addEventListener("click", async () => {
    if (stopEditing) {
      endEditing();
      return;
    }
    edit.disabled = true;
    say(t(lang, "status.loadingEditor"));
    try {
      const module = (await import("../../src/editor")) as unknown as EditorModule;
      if (typeof module.enableEditing !== "function") {
        say(t(lang, "status.noEditor"));
        return;
      }
      const editor = module.enableEditing(tree, { text: activeText(), storage: true });
      stopEditing = () => {
        editor.disable?.();
      };
      editor.enable?.();
      document.body.classList.add("is-editing");
      edit.textContent = t(lang, "game.done");
      say(t(lang, "status.editing"));
    } catch {
      say(t(lang, "status.editorFailed"));
    } finally {
      edit.disabled = false;
    }
  });

  onLanguage((next) => {
    lang = next;
    tree.setLocale(next);
    applyLanguage(next);
  });
}

// ---- boot -----------------------------------------------------------------

function boot(): void {
  lang = getLang();
  const toggle = byId<HTMLSelectElement>("lang-toggle");
  if (toggle) {
    toggle.value = lang;
    toggle.addEventListener("change", () => {
      const next = toggle.value;
      if (next === "en" || next === "nl") setLang(next);
    });
  }
  applyStaticLanguage(lang);
  applyPageMeta();
  initTheme();
  initHero();
  if (document.body.classList.contains("page-home")) initIndex();
  if (document.body.classList.contains("page-game")) mountGame();
  onLanguage((next) => {
    lang = next;
    applyStaticLanguage(lang);
    applyPageMeta();
    applyTheme(currentTheme());
    heroTree?.setLocale(lang);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
