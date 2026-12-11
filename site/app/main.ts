/**
 * Gallery app. One bundle for the index and the game pages.
 *
 * It reads data the build wrote into the page, mounts the library, and keeps
 * all state local. No network except for the template files it previews.
 */
import { GameTree } from "../../src/index";
import type { Direction } from "../../src/core";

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
}

interface GalleryData {
  games: GalleryGame[];
  heroSlug: string;
}

interface GameMeta {
  slug: string;
  file: string;
  direction: string;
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

function rangeLabel(game: GalleryGame): string {
  return `${humanRange(game.players)} players · ${humanRange(game.time)} min · ${titleCase(game.complexity)}`;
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
  toggle.textContent = mode === "dark" ? "Light mode" : "Dark mode";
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
    const response = await fetch(`/trees/${encodeURIComponent(game.file)}`);
    if (!response.ok) return;
    const text = await response.text();
    new GameTree(host, {
      text,
      theme: "pandaqi",
      direction: game.direction as Direction,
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
  cta.textContent = "View tree";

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
    const query = params.toString();
    history.replaceState(null, "", query ? `?${query}` : location.pathname);
  };

  const render = (): void => {
    const filters = readFilters();
    const visible = games.filter((game) => matches(game, filters));
    grid.replaceChildren(...visible.map(cardElement));
    const noun = visible.length === 1 ? "tree" : "trees";
    if (count) count.textContent = `${visible.length} ${noun}`;
    if (empty) empty.hidden = visible.length > 0;
    writeURL(filters);
    watchPreviews(
      [...grid.querySelectorAll<HTMLElement>(".card-preview")],
      games,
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
}

function initHero(): void {
  const host = byId("pq-hero");
  const source = textOf<HTMLScriptElement>("pq-hero-source");
  if (!host || !source.trim()) return;
  try {
    new GameTree(host, {
      text: decodeSource(source),
      theme: "pandaqi",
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

// ---- game page ------------------------------------------------------------

function mountGame(): void {
  const host = byId("pq-game");
  const source = decodeSource(textOf<HTMLScriptElement>("pq-tree-source"));
  if (!host || !source.trim()) return;

  const meta = readJSON<GameMeta>("pq-game-meta");
  const tree = new GameTree(host, {
    text: source,
    theme: "pandaqi",
    direction: (meta?.direction ?? "down") as Direction,
    height: "70vh",
    persist: false,
  });

  const status = byId("pq-game-status");
  const say = (message: string): void => {
    if (status) status.textContent = message;
  };

  byId<HTMLButtonElement>("play-tree")?.addEventListener("click", () => {
    tree.play();
    say("Walk the tree: choose an outcome at each step.");
  });

  byId<HTMLButtonElement>("print-tree")?.addEventListener("click", () => {
    tree.print();
    say("The print dialog shows one page.");
  });

  const sourceText = byId<HTMLPreElement>("pq-source-text");
  if (sourceText) sourceText.textContent = source;

  byId<HTMLButtonElement>("copy-source")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(source);
      say("Source copied.");
    } catch {
      say("Copy failed. Select the text in the source block.");
    }
  });

  const edit = byId<HTMLButtonElement>("edit-tree");
  let stopEditing: (() => void) | undefined;

  const endEditing = (): void => {
    stopEditing?.();
    stopEditing = undefined;
    document.body.classList.remove("is-editing");
    if (edit) edit.textContent = "Edit";
    say("Editing is local only. Download the file to keep your changes.");
  };

  edit?.addEventListener("click", async () => {
    if (stopEditing) {
      endEditing();
      return;
    }
    edit.disabled = true;
    say("Loading the editor…");
    try {
      const module = (await import("../../src/editor")) as unknown as EditorModule;
      if (typeof module.enableEditing !== "function") {
        say("The editor is not part of this build yet. Download the source and edit it as text.");
        return;
      }
      const editor = module.enableEditing(tree, { text: source, storage: true });
      stopEditing = () => {
        editor.disable?.();
      };
      editor.enable?.();
      document.body.classList.add("is-editing");
      edit.textContent = "Done";
      say("Editing is local only. Download the file to keep your changes.");
    } catch {
      say("The editor could not be loaded. You can still download the source.");
    } finally {
      edit.disabled = false;
    }
  });
}

// ---- boot -----------------------------------------------------------------

function boot(): void {
  initTheme();
  initHero();
  if (document.body.classList.contains("page-home")) initIndex();
  if (document.body.classList.contains("page-game")) mountGame();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
