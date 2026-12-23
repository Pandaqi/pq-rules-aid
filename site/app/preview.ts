/** Lazy card previews and the home-page hero tree. */
import { RulesAid } from "../../src/entries/index";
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
const previewTrees = new Set<RulesAid>();
export let heroTree: RulesAid | undefined;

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
    const tree = new RulesAid(host, {
      text,
      theme: currentTreeTheme(),
      direction: "down",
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
  const activate = (host: HTMLElement): void => {
    const game = bySlug.get(host.dataset.slug ?? "");
    if (!game) return;
    const image = host.querySelector<HTMLImageElement>("img[data-cover-img]");
    if (!image) {
      void mountPreview(host, game);
      return;
    }
    let done = false;
    const fallback = (): void => {
      if (done) return;
      done = true;
      image.remove();
      delete host.dataset.previewMounted;
      void mountPreview(host, game);
    };
    image.addEventListener("error", fallback, { once: true });
    if (image.complete && image.naturalWidth === 0 && image.getAttribute("src")) fallback();
  };
  if (typeof IntersectionObserver === "undefined") {
    for (const host of hosts) activate(host);
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        activate(entry.target as HTMLElement);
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
    heroTree = new RulesAid(host, {
      text: base,
      src: hero?.file ? `/trees/${encodeURIComponent(hero.file)}` : undefined,
      locale: currentLang(),
      theme: currentTreeTheme(),
      brief: true,
      direction: "down",
      toolbar: false,
      settings: false,
      persist: false,
      height: "22rem",
      silentErrors: true,
    });
    host.inert = true;
    // Show the whole example, however narrow the card is. The library keeps a
    // readability floor, which would cut off the sides here.
    const tree = heroTree;
    // Late, because a font or a translation can redraw the tree after it loads.
    let timer = 0;
    const whole = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => tree.fit({ minScale: 0.3 }), 250);
    };
    tree.on("render", whole);
    void document.fonts?.ready.then(whole);
    window.addEventListener("resize", whole);
    whole();
  } catch {
    // The hero is decoration; the gallery grid is the product.
  }
}
