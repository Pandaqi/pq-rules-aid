/** Gallery index: search, tag chips, numeric filters and the random button. */
import { onLanguage, t } from "./i18n";
import {
  byId,
  currentLang,
  localized,
  rangeLabel,
  rangeOf,
  readJSON,
  type GalleryData,
  type GalleryGame,
} from "./shared";
import { watchPreviews } from "./preview";
import { readFavorites, toggleFavorite } from "./storage";
import { createCardCover } from "./ui/covers";

interface FilterState {
  q: string;
  players: string;
  time: string;
  complexity: string;
  tags: string[];
}

interface TagOption {
  tag: string;
  count: number;
}

const TAG_LIMIT = 14;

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
  if (filters.tags.length && !filters.tags.some((tag) => game.tags.includes(tag))) return false;
  return true;
}

function cardElement(game: GalleryGame, favorites: Set<string>): HTMLElement {
  const article = document.createElement("article");
  article.className = "card";
  article.dataset.slug = game.slug;
  const favorite = favorites.has(game.slug);
  article.classList.toggle("is-favorite", favorite);

  const link = document.createElement("a");
  link.className = "card-link";
  link.href = `/${game.slug}/`;

  const preview = document.createElement("div");
  preview.className = "card-preview";
  preview.dataset.slug = game.slug;
  preview.setAttribute("aria-hidden", "true");
  if (game.cover) preview.append(createCardCover(game.cover));

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = game.title;

  const meta = document.createElement("p");
  meta.className = "card-meta";
  meta.textContent = rangeLabel(game);

  body.append(title, meta);

  if (game.tags.length) {
    const tags = document.createElement("p");
    tags.className = "card-tags";
    for (const tag of game.tags.slice(0, 3)) {
      const span = document.createElement("span");
      span.className = "tag";
      span.textContent = tag;
      tags.append(span);
    }
    body.append(tags);
  }

  const cta = document.createElement("span");
  cta.className = "card-cta";
  cta.textContent = t(currentLang(), "card.view");
  body.append(cta);

  link.append(preview, body);
  const star = document.createElement("button");
  star.type = "button";
  star.className = "card-favorite";
  star.dataset.favorite = game.slug;
  star.setAttribute("aria-pressed", String(favorite));
  const label = t(currentLang(), favorite ? "card.unfavorite" : "card.favorite");
  star.setAttribute("aria-label", label);
  star.title = label;
  star.textContent = "★";
  article.append(link, star);
  return article;
}

function tagOptions(games: GalleryGame[]): TagOption[] {
  const counts = new Map<string, number>();
  for (const game of games) {
    for (const tag of game.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

function drawTags(
  container: HTMLElement,
  options: TagOption[],
  selected: string[],
  showAll: boolean,
): void {
  container.hidden = options.length === 0;
  const wanted = new Set(selected);
  const shown = options.filter((option) => wanted.has(option.tag));
  for (const option of options) {
    if (!showAll && shown.length >= TAG_LIMIT) break;
    if (!wanted.has(option.tag)) shown.push(option);
  }
  const buttons: HTMLElement[] = shown.map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tag-chip";
    button.dataset.tag = option.tag;
    button.setAttribute("aria-pressed", String(wanted.has(option.tag)));
    const label = document.createElement("span");
    label.textContent = option.tag;
    const count = document.createElement("span");
    count.className = "tag-chip-count";
    count.textContent = String(option.count);
    button.append(label, count);
    return button;
  });
  if (showAll ? options.length > TAG_LIMIT : shown.length < options.length) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "tag-more";
    more.dataset.more = "tags";
    more.setAttribute("aria-expanded", String(showAll));
    more.textContent = t(currentLang(), showAll ? "filter.fewerTags" : "filter.moreTags");
    buttons.push(more);
  }
  container.replaceChildren(...buttons);
}

export function initIndex(): void {
  const data = readJSON<GalleryData>("pq-gallery-data");
  const grid = byId("gallery-grid");
  if (!data || !grid) return;

  const games = data.games;
  const search = byId<HTMLInputElement>("filter-q");
  const players = byId<HTMLSelectElement>("filter-players");
  const time = byId<HTMLSelectElement>("filter-time");
  const complexity = byId<HTMLSelectElement>("filter-complexity");
  const tagBox = byId("tag-filter");
  const random = byId<HTMLButtonElement>("random-tree");
  const favoritesToggle = byId<HTMLButtonElement>("filter-favorites");
  const favoritesCount = byId("favorites-count");
  const count = byId("result-count");
  const empty = byId("gallery-empty");
  const form = byId<HTMLFormElement>("gallery-filters");

  let selectedTags: string[] = [];
  let showAllTags = false;
  let visibleGames: GalleryGame[] = [];
  let favorites = readFavorites();
  let favoritesOnly = false;

  const readFilters = (): FilterState => ({
    q: search?.value ?? "",
    players: players?.value ?? "any",
    time: time?.value ?? "any",
    complexity: complexity?.value ?? "any",
    tags: selectedTags,
  });

  const writeURL = (filters: FilterState): void => {
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set("q", filters.q.trim());
    if (filters.players !== "any") params.set("players", filters.players);
    if (filters.time !== "any") params.set("time", filters.time);
    if (filters.complexity !== "any") params.set("complexity", filters.complexity);
    if (filters.tags.length) params.set("tags", filters.tags.join(","));
    if (currentLang() !== "en") params.set("lang", currentLang());
    const query = params.toString();
    history.replaceState(null, "", query ? `?${query}` : location.pathname);
  };

  const render = (): void => {
    const filters = readFilters();
    const localizedGames = games.map(localized);
    const focused = document.activeElement as HTMLElement | null;
    const focusedTag = focused?.dataset.tag;
    const focusedMore = focused?.dataset.more === "tags";
    const focusedFavorite = focused?.dataset.favorite;
    if (tagBox) drawTags(tagBox, tagOptions(localizedGames), filters.tags, showAllTags);
    if (tagBox && focusedTag) {
      const next = [...tagBox.children].find(
        (child) => (child as HTMLElement).dataset.tag === focusedTag,
      );
      next?.focus();
    } else if (tagBox && focusedMore) {
      tagBox.querySelector<HTMLElement>("[data-more='tags']")?.focus();
    }
    const favoriteSet = new Set(favorites);
    const knownFavorites = localizedGames.filter((game) => favoriteSet.has(game.slug));
    if (favoritesToggle) {
      favoritesToggle.setAttribute("aria-pressed", String(favoritesOnly));
      favoritesToggle.classList.toggle("is-active", favoritesOnly);
    }
    if (favoritesCount) {
      favoritesCount.textContent = String(knownFavorites.length);
      favoritesCount.hidden = knownFavorites.length === 0;
    }
    visibleGames = localizedGames.filter(
      (game) => matches(game, filters) && (!favoritesOnly || favoriteSet.has(game.slug)),
    );
    grid.replaceChildren(...visibleGames.map((game) => cardElement(game, favoriteSet)));
    if (focusedFavorite) {
      grid.querySelector<HTMLElement>(`[data-favorite="${focusedFavorite}"]`)?.focus();
    }
    const countKey = visibleGames.length === 1 ? "gallery.count.one" : "gallery.count.many";
    if (count) count.textContent = t(currentLang(), countKey, { count: visibleGames.length });
    if (empty) empty.hidden = visibleGames.length > 0;
    if (random) random.disabled = visibleGames.length === 0;
    writeURL(filters);
    watchPreviews(
      [...grid.querySelectorAll<HTMLElement>(".card-preview")],
      visibleGames,
    );
  };

  const applyFromURL = (): void => {
    const params = new URLSearchParams(location.search);
    if (search) search.value = params.get("q") ?? "";
    if (players) players.value = params.get("players") ?? "any";
    if (time) time.value = params.get("time") ?? "any";
    if (complexity) complexity.value = params.get("complexity") ?? "any";
    selectedTags = (params.get("tags") ?? "").split(",").filter(Boolean);
  };

  const reset = (): void => {
    if (search) search.value = "";
    if (players) players.value = "any";
    if (time) time.value = "any";
    if (complexity) complexity.value = "any";
    selectedTags = [];
    favoritesOnly = false;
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
  tagBox?.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (target?.closest("[data-more='tags']")) {
      showAllTags = !showAllTags;
      render();
      return;
    }
    const button = target?.closest<HTMLButtonElement>("[data-tag]");
    const tag = button?.dataset.tag;
    if (!tag) return;
    selectedTags = selectedTags.includes(tag)
      ? selectedTags.filter((value) => value !== tag)
      : [...selectedTags, tag];
    render();
  });
  random?.addEventListener("click", () => {
    if (!visibleGames.length) return;
    const pick = visibleGames[Math.floor(Math.random() * visibleGames.length)];
    location.href = `/${pick.slug}/`;
  });
  favoritesToggle?.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    render();
    favoritesToggle.focus();
  });
  grid.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "[data-favorite]",
    );
    const slug = button?.dataset.favorite;
    if (!slug) return;
    favorites = toggleFavorite(slug);
    render();
  });
  form?.addEventListener("submit", (event) => event.preventDefault());
  byId("filter-clear")?.addEventListener("click", reset);
  byId("empty-clear")?.addEventListener("click", reset);
  // `/` is the common shortcut for site search. It never steals a key from a
  // field the reader is already typing in.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
    event.preventDefault();
    search?.focus();
  });
  onLanguage(() => {
    // Tags are stored in the tree's language, so a new language starts clean.
    selectedTags = [];
    showAllTags = false;
    render();
  });
}
