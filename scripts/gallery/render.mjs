/**
 * Gallery HTML. The page pieces live in `render/`; this module keeps the
 * small public surface that the build and the tests import.
 */
export {
  canonicalFor,
  embedJSON,
  embedSource,
  escapeHTML,
  gameUrl,
  ICONS,
  icon,
  NOTE,
  page,
  summaryLine,
  titleCase,
} from "./render/page.mjs";
export { renderIndex } from "./render/index-page.mjs";
export { relatedFor, renderGamePage } from "./render/game-page.mjs";
export {
  render404,
  renderManifest,
  renderNew,
  renderRobots,
  renderSitemap,
} from "./render/other-pages.mjs";
