/**
 * Gallery boot. One bundle for the index and the game pages.
 *
 * It reads data the build wrote into the page, mounts the library, and keeps
 * all state local. No network except for the template files it previews.
 */
import { applyStaticLanguage, getLang, loadLang, onLanguage, setLang, t } from "./i18n";
import { byId, currentLang, setCurrentLang, setMetaDescription } from "./shared";
import { applyTheme, currentTheme, initTheme } from "./theme";
import { heroTree, initHero } from "./preview";
import { initIndex } from "./index-page";
import { initRecent } from "./recent";
import { mountGame } from "./game-page";
import { mountNew } from "./ui/new-page";
import { initCoverFallbacks } from "./ui/covers";
import { initFeedback } from "./ui/feedback";

function applyPageMeta(): void {
  if (document.body.classList.contains("page-home")) {
    document.title = t(currentLang(), "meta.title");
    setMetaDescription(t(currentLang(), "meta.description"));
  } else if (document.body.classList.contains("page-404")) {
    document.title = t(currentLang(), "notfound.meta");
    setMetaDescription(t(currentLang(), "notfound.description"));
  }
}

async function boot(): Promise<void> {
  setCurrentLang(getLang());
  await loadLang(currentLang());
  const toggle = byId<HTMLSelectElement>("lang-toggle");
  if (toggle) {
    toggle.value = currentLang();
    toggle.addEventListener("change", () => {
      void setLang(toggle.value);
    });
  }
  applyStaticLanguage(currentLang());
  applyPageMeta();
  initTheme();
  // Register before the pages so they read the new language from shared state.
  onLanguage((next) => {
    setCurrentLang(next);
    applyStaticLanguage(next);
    applyPageMeta();
    applyTheme(currentTheme());
    heroTree?.setLocale(next);
  });
  initCoverFallbacks();
  initFeedback();
  initHero();
  if (document.body.classList.contains("page-home")) {
    initIndex();
    initRecent();
  }
  if (document.body.classList.contains("page-new")) void mountNew();
  else if (document.body.classList.contains("page-game")) mountGame();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => void boot(), { once: true });
} else {
  void boot();
}
