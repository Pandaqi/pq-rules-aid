/**
 * Gallery UI text and the language switch. The tree itself uses the library's
 * message table; this file only covers the page around it.
 */
export type Lang = "en" | "nl";

const en: Record<string, string> = {
  "meta.title": "Pandaqi Game Trees - one turn, one tree",
  "meta.description":
    "Friendly, printable decision trees for board games. Read one turn, print it, and play tonight. Free and open source.",
  "skip": "Skip to content",
  "nav.gallery": "Gallery",
  "nav.syntax": "Syntax",
  "nav.docs": "Docs",
  "language.label": "Language",
  "theme.dark": "Dark mode",
  "theme.light": "Light mode",
  "footer.note":
    "These trees are original summaries, not official rules. Check the official rulebook.",
  "footer.sitemap": "Sitemap",
  "hero.eyebrow": "Board game rulebooks, turned into trees",
  "hero.title": "Follow one turn. Skip the wall of text.",
  "hero.lede":
    "Clear, printable decision trees for the games on your shelf. Pick a game, read one turn, play tonight.",
  "hero.browse": "Browse the trees",
  "hero.make": "Make your own",
  "hero.nojs":
    "JavaScript draws the example tree. Every tree below has a downloadable source file.",
  "gallery.title": "The trees",
  "gallery.count.one": "{count} tree",
  "gallery.count.many": "{count} trees",
  "filter.label": "Filter the trees",
  "filter.search": "Search",
  "filter.placeholder": "Game, tag or idea",
  "filter.players": "Players",
  "filter.any": "Any",
  "filter.time": "Time",
  "filter.under30": "Under 30 min",
  "filter.30-60": "30-60 min",
  "filter.60plus": "60+ min",
  "filter.complexity": "Complexity",
  "filter.light": "Light",
  "filter.medium": "Medium",
  "filter.heavy": "Heavy",
  "filter.clear": "Clear",
  "empty.text": "No trees match.",
  "empty.clear": "Clear the filters.",
  "syntax.title": "A tree is a text file",
  "syntax.docs": "Read the docs",
  "syntax.lede":
    "Write an outline, or write Markdown headings. Add a jump with -->. The tree does the rest.",
  "syntax.outline": "Outline",
  "syntax.headings": "Markdown headings",
  "card.view": "View tree",
  "game.gallery": "Gallery",
  "game.eyebrow": "Game tree · {format}",
  "game.players": "Players",
  "game.time": "Time",
  "game.complexity": "Complexity",
  "game.syntax": "Syntax",
  "game.min": "min",
  "game.format.outline": "Outline",
  "game.format.headings": "Headings",
  "game.play": "Play",
  "game.print": "Print",
  "game.edit": "Edit",
  "game.done": "Done",
  "game.download": "Download .{ext}",
  "game.source": "View the tree source",
  "game.copy": "Copy text",
  "game.nojs":
    "JavaScript draws the tree. You can still download the source file and read it as text.",
  "game.headingNote":
    "This tree uses Markdown headings. The same graph works as an outline too.",
  "game.notOfficial": "Not official rules.",
  "game.notOfficialBody": "This tree is an original summary to help you play.",
  "game.readRules": "Read the rules source",
  "game.prev": "Previous",
  "game.next": "Next",
  "game.more": "More trees",
  "game.brief": "Show the full tree",
  "game.full": "Show the short tree",
  "game.shortHint": "This is the short version. Open the full tree for every step.",
  "game.englishOnly": "This tree is not translated yet. You see the English version.",
  "status.walk": "Walk the tree: choose an outcome at each step.",
  "status.print": "The print dialog shows one page.",
  "status.copied": "Source copied.",
  "status.copyFailed": "Copy failed. Select the text in the source block.",
  "status.editing": "Editing is local only. Download the file to keep your changes.",
  "status.loadingEditor": "Loading the editor…",
  "status.noEditor":
    "The editor is not part of this build yet. Download the source and edit it as text.",
  "status.editorFailed": "The editor could not be loaded. You can still download the source.",
  "notfound.meta": "Tree not found - Pandaqi Game Trees",
  "notfound.description": "This tree is not in the gallery.",
  "notfound.title": "Tree not found",
  "notfound.lede": "This page is not in the gallery. It may have moved, or the link has a typo.",
  "notfound.back": "Back to the gallery",
  "notfound.try": "Try one of these",
};

const nl: Record<string, string> = {
  "meta.title": "Pandaqi Game Trees - één beurt, één boom",
  "meta.description":
    "Vriendelijke, printbare beslisbomen voor bordspellen. Lees één beurt, print hem en speel vanavond. Gratis en open source.",
  "skip": "Naar de inhoud",
  "nav.gallery": "Galerij",
  "nav.syntax": "Syntax",
  "nav.docs": "Docs",
  "language.label": "Taal",
  "theme.dark": "Donkere modus",
  "theme.light": "Lichte modus",
  "footer.note":
    "Deze bomen zijn eigen samenvattingen, geen officiële regels. Controleer het officiële regelboek.",
  "footer.sitemap": "Sitemap",
  "hero.eyebrow": "Regelboeken omgezet in bomen",
  "hero.title": "Volg één beurt. Sla de muur van tekst over.",
  "hero.lede":
    "Duidelijke, printbare beslisbomen voor de spellen in je kast. Kies een spel, lees één beurt en speel vanavond.",
  "hero.browse": "Bekijk de bomen",
  "hero.make": "Maak je eigen boom",
  "hero.nojs":
    "JavaScript tekent de voorbeeldboom. Elke boom hieronder heeft een bronbestand om te downloaden.",
  "gallery.title": "De bomen",
  "gallery.count.one": "{count} boom",
  "gallery.count.many": "{count} bomen",
  "filter.label": "Filter de bomen",
  "filter.search": "Zoeken",
  "filter.placeholder": "Spel, tag of idee",
  "filter.players": "Spelers",
  "filter.any": "Alle",
  "filter.time": "Tijd",
  "filter.under30": "Minder dan 30 min",
  "filter.30-60": "30-60 min",
  "filter.60plus": "60+ min",
  "filter.complexity": "Complexiteit",
  "filter.light": "Licht",
  "filter.medium": "Gemiddeld",
  "filter.heavy": "Zwaar",
  "filter.clear": "Wissen",
  "empty.text": "Geen bomen gevonden.",
  "empty.clear": "Wis de filters.",
  "syntax.title": "Een boom is een tekstbestand",
  "syntax.docs": "Lees de uitleg",
  "syntax.lede":
    "Schrijf een overzicht of Markdown-koppen. Voeg een sprong toe met -->. De boom doet de rest.",
  "syntax.outline": "Overzicht",
  "syntax.headings": "Markdown-koppen",
  "card.view": "Bekijk de boom",
  "game.gallery": "Galerij",
  "game.eyebrow": "Beslisboom · {format}",
  "game.players": "Spelers",
  "game.time": "Tijd",
  "game.complexity": "Complexiteit",
  "game.syntax": "Syntax",
  "game.min": "min",
  "game.format.outline": "Overzicht",
  "game.format.headings": "Koppen",
  "game.play": "Speel",
  "game.print": "Print",
  "game.edit": "Bewerk",
  "game.done": "Klaar",
  "game.download": "Download .{ext}",
  "game.source": "Bekijk de bron",
  "game.copy": "Kopieer tekst",
  "game.nojs":
    "JavaScript tekent de boom. Je kunt nog wel het bronbestand downloaden en als tekst lezen.",
  "game.headingNote":
    "Deze boom gebruikt Markdown-koppen. Dezelfde graaf werkt ook als overzicht.",
  "game.notOfficial": "Geen officiële regels.",
  "game.notOfficialBody": "Deze boom is een eigen samenvatting om je te helpen spelen.",
  "game.readRules": "Lees de regelbron",
  "game.prev": "Vorige",
  "game.next": "Volgende",
  "game.more": "Meer bomen",
  "game.brief": "Toon de volledige boom",
  "game.full": "Toon de korte boom",
  "game.shortHint": "Dit is de korte versie. Open de volledige boom voor alle stappen.",
  "game.englishOnly": "Deze boom is nog niet vertaald. Je ziet de Engelse versie.",
  "status.walk": "Speel de boom: kies bij elke stap een uitkomst.",
  "status.print": "Het printvenster toont één pagina.",
  "status.copied": "Bron gekopieerd.",
  "status.copyFailed": "Kopiëren mislukt. Selecteer de tekst in het bronblok.",
  "status.editing": "Bewerken is alleen lokaal. Download het bestand om je wijzigingen te bewaren.",
  "status.loadingEditor": "De editor wordt geladen…",
  "status.noEditor":
    "De editor zit nog niet in deze build. Download de bron en bewerk hem als tekst.",
  "status.editorFailed": "De editor kon niet worden geladen. Je kunt de bron nog downloaden.",
  "notfound.meta": "Boom niet gevonden - Pandaqi Game Trees",
  "notfound.description": "Deze boom staat niet in de galerij.",
  "notfound.title": "Boom niet gevonden",
  "notfound.lede":
    "Deze pagina staat niet in de galerij. Misschien is hij verplaatst of zit er een fout in de link.",
  "notfound.back": "Terug naar de galerij",
  "notfound.try": "Probeer een van deze",
};

const tables: Record<Lang, Record<string, string>> = { en, nl };

export function t(lang: Lang, key: string, values: Record<string, string | number> = {}): string {
  const template = tables[lang][key] ?? en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    values[name] === undefined ? match : String(values[name]),
  );
}

function isLang(value: string | null | undefined): value is Lang {
  return value === "en" || value === "nl";
}

const STORAGE_KEY = "pq-gallery:lang";

export function getLang(): Lang {
  const query = new URLSearchParams(location.search).get("lang");
  if (isLang(query)) return query;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLang(stored)) return stored;
  } catch {
    // Private mode: use the page language.
  }
  const page = document.documentElement.lang.split("-")[0];
  return isLang(page) ? page : "en";
}

export function setLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  const url = new URL(location.href);
  if (lang === "en") url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  window.dispatchEvent(new CustomEvent("pq:language", { detail: { lang } }));
}

export function onLanguage(callback: (lang: Lang) => void): () => void {
  const listener = (event: Event): void => {
    const detail = (event as CustomEvent<{ lang: Lang }>).detail;
    callback(detail?.lang ?? getLang());
  };
  window.addEventListener("pq:language", listener);
  return () => window.removeEventListener("pq:language", listener);
}

export function applyStaticLanguage(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = element.dataset.i18n;
    if (key) element.textContent = t(lang, key);
  }
  for (const element of document.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]")) {
    const key = element.dataset.i18nPlaceholder;
    if (key) element.placeholder = t(lang, key);
  }
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-aria-label]")) {
    const key = element.dataset.i18nAriaLabel;
    if (key) element.setAttribute("aria-label", t(lang, key));
  }
  for (const element of document.querySelectorAll<HTMLElement>("[data-i18n-title]")) {
    const key = element.dataset.i18nTitle;
    if (key) element.title = t(lang, key);
  }
  const toggle = document.getElementById("lang-toggle") as HTMLSelectElement | null;
  if (toggle) toggle.value = lang;
}
