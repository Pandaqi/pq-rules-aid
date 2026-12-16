/** The home page row of trees this reader opened before. */
import { onLanguage } from "./i18n";
import {
  byId,
  localized,
  rangeLabel,
  readJSON,
  type GalleryData,
  type GalleryGame,
} from "./shared";
import { clearRecent, readRecent } from "./storage";
import { coverThumb } from "./ui/covers";

export function initRecent(): void {
  const section = byId("recent");
  const list = byId("recent-list");
  if (!section || !list) return;
  const data = readJSON<GalleryData>("pq-gallery-data");
  if (!data) return;
  const bySlug = new Map(data.games.map((game) => [game.slug, game]));

  const render = (): void => {
    const games = readRecent()
      .map((slug) => bySlug.get(slug))
      .filter((game): game is GalleryGame => !!game)
      .map(localized);
    section.hidden = games.length === 0;
    list.replaceChildren(
      ...games.map((game) => {
        const link = document.createElement("a");
        link.className = "recent-item";
        link.href = `/${game.slug}/`;
        const title = document.createElement("span");
        title.className = "recent-item-title";
        title.textContent = game.title;
        const meta = document.createElement("span");
        meta.className = "recent-item-meta";
        meta.textContent = rangeLabel(game);
        link.append(coverThumb(game.cover), title, meta);
        return link;
      }),
    );
  };

  render();
  byId("recent-clear")?.addEventListener("click", () => {
    clearRecent();
    render();
  });
  onLanguage(render);
}
