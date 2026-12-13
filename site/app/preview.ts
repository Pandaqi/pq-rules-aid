/** Lazy card previews and the home-page hero tree. */
import { GameTree } from "../../src/entries/index";
import {
  byId,
  currentLang,
  decodeSource,
  readJSON,
  textOf,
  type GalleryData,
  type GalleryGame,
} from "./shared";
import { currentTreeTheme } from "./theme";

let observer: IntersectionObserver | undefined;
const previewTrees = new Set<GameTree>();
export let heroTree: GameTree | undefined;

/** Drop the old card trees before their hosts leave the document. */
export function destroyPreviews(): void {
  observer?.disconnect();
  observer = undefined;
  for (const tree of previewTrees) tree.destroy();
  previewTrees.clear();
}

async function mountPreview(host: HTMLElement, game: GalleryGame): Promise<void> {
  if (host.dataset.previewMounted) return;
  host.dataset.previewMounted = "1";
  if (host.closest("[inert]")) return;
  try {
    const variant = game.variants?.[currentLang()];
    const response = await fetch(`/trees/${encodeURIComponent(variant?.file ?? game.file)}`);
    if (!response.ok) return;
    const text = await response.text();
    if (!host.isConnected) return;
    const tree = new GameTree(host, {
      text,
      theme: currentTreeTheme(),
      direction: "right",
      locale: variant ? currentLang() : "en",
      brief: true,
      toolbar: false,
      settings: false,
      persist: false,
      height: "168px",
      silentErrors: true,
    });
    previewTrees.add(tree);
    host.inert = true;
  } catch {
    // A preview is decoration. A missing one must not break the card.
  }
}

export function watchPreviews(hosts: HTMLElement[], games: GalleryGame[]): void {
  destroyPreviews();
  const bySlug = new Map(games.map((game) => [game.slug, game]));
  const mount = (host: HTMLElement): void => {
    const game = bySlug.get(host.dataset.slug ?? "");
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

export function initHero(): void {
  const host = byId("pq-hero");
  const source = textOf<HTMLScriptElement>("pq-hero-source");
  if (!host || !source.trim()) return;
  try {
    const data = readJSON<GalleryData>("pq-gallery-data");
    const hero = data?.games.find((game) => game.slug === data.heroSlug);
    const base = decodeSource(source);
    heroTree = new GameTree(host, {
      text: base,
      src: hero?.file ? `/trees/${encodeURIComponent(hero.file)}` : undefined,
      locale: currentLang(),
      theme: currentTreeTheme(),
      brief: true,
      direction: "right",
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
