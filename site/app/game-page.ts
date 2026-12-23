/** One game page: mount the tree, follow language, keep the step in the URL. */
import { RulesAid } from "../../src/entries/index";
import { mountPrint } from "./ui/print-choice";
import { onLanguage, t, translateTag, type Lang } from "./i18n";
import {
  byId,
  currentLang,
  humanRange,
  readJSON,
  setLabel,
  setMetaDescription,
  textOf,
  decodeSource,
  type GameMeta,
} from "./shared";
import { currentTreeTheme, rememberTreeTheme } from "./theme";
import { rememberVisit } from "./storage";

interface EditorHandle {
  enable?: () => void;
  disable?: () => void;
  destroy?: () => void;
}

interface EditorModule {
  enableEditing?: (tree: RulesAid, options?: Record<string, unknown>) => EditorHandle;
}

export function mountGame(): void {
  const host = byId("pq-game");
  const source = decodeSource(textOf<HTMLScriptElement>("pq-tree-source"));
  if (!host || !source.trim()) return;

  const meta = readJSON<GameMeta>("pq-game-meta");
  rememberVisit(meta?.slug ?? location.pathname.split("/").filter(Boolean)[0] ?? "");
  const texts: Record<string, string> = { en: source };
  const files: Record<string, string> = { ...(meta?.files ?? {}) };
  if (!files.en) files.en = meta?.file ?? "";
  const activeText = (): string => texts[currentLang()] ?? texts.en ?? source;
  const activeFile = (): string => files[currentLang()] ?? files.en ?? "";
  const baseTitle = byId("pq-game-title")?.textContent?.trim() ?? "";
  const initialStep = new URLSearchParams(location.search).get("step") ?? undefined;
  const stepUrl = (id: string | null): URL => {
    const url = new URL(location.href);
    if (id) url.searchParams.set("step", id);
    else url.searchParams.delete("step");
    return url;
  };
  const linkForNode = (id: string): string => stepUrl(id).toString();
  const printing = mountPrint(
    () => tree,
    () => say(t(currentLang(), "status.print")),
  );
  const tree: RulesAid = new RulesAid(host, {
    text: source,
    src: files.en ? `/trees/${encodeURIComponent(files.en)}` : undefined,
    filename: meta?.file,
    locale: currentLang(),
    theme: currentTreeTheme(),
    direction: "down",
    height: "70vh",
    brief: true,
    persist: false,
    step: initialStep,
    linkForNode,
  });

  tree.on("render", () => resize());
  window.addEventListener("resize", () => resize());

  const status = byId("pq-game-status");
  const say = (message: string): void => {
    if (status) status.textContent = message;
  };
  const detailButtons = (["brief", "medium", "full"] as const).map(
    (level) => [level, byId<HTMLButtonElement>(`detail-${level}`)] as const,
  );
  const sourceText = byId<HTMLPreElement>("pq-source-text");
  const edit = byId<HTMLButtonElement>("edit-tree");
  let stopEditing: (() => void) | undefined;

  const syncStep = (id: string | null): void => {
    const url = stepUrl(id);
    history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };
  tree.on("select", ({ node }) => syncStep(node?.id ?? null));
  tree.on("settings", () => {
    if (!tree.getSelection()) syncStep(null);
  });
  // A link can name a step that the current text no longer has.
  window.requestAnimationFrame(() => {
    if (initialStep && !tree.getSelection()) syncStep(null);
  });

  const walkingNow = (): boolean =>
    host.dataset.mode === "walk" || !!host.querySelector('[data-mode="walk"]');
  const narrow = window.matchMedia("(max-width: 720px)");
  // A tree reads top to bottom, so the box grows with it and the page scrolls.
  // Walking and editing keep a screen-sized box instead.
  const sizeToTree = (): void => {
    const canvas = host.querySelector<HTMLElement>(".pq-canvas");
    const bounds = tree.layoutResult?.bounds;
    if (walkingNow() || stopEditing) {
      tree.setHeight("min(88vh, 720px)");
      return;
    }
    if (tree.view === "list") {
      tree.setHeight("min(80vh, 640px)");
      return;
    }
    if (!canvas?.clientWidth || !bounds) return;
    const floor = narrow.matches ? 0.75 : 0.85;
    const zoom = Math.min(1, Math.max(floor, (canvas.clientWidth - 24) / bounds.w));
    const around = host.offsetHeight - canvas.clientHeight;
    const needed = Math.min(2400, Math.max(300, bounds.h * zoom + 32));
    tree.setHeight(`${Math.round(needed + around)}px`);
    tree.fit({ minScale: zoom });
  };
  const resize = (): void => void window.requestAnimationFrame(sizeToTree);

  const syncDetail = (): void => {
    for (const [level, button] of detailButtons) {
      button?.setAttribute("aria-pressed", String(tree.detail === level));
    }
    resize();
  };
  // The display panel inside the tree can change the look too.
  tree.on("settings", () => {
    syncDetail();
    rememberTreeTheme(tree.settings.theme);
  });

  // Play can start from the page button or from a step inside the tree. Either
  // way the tree may be below the screen, so bring it into view.
  let wasWalking = walkingNow();
  new MutationObserver(() => {
    const walking = walkingNow();
    if (walking === wasWalking) return;
    wasWalking = walking;
    sizeToTree();
    if (!walking) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    host.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }).observe(host, { attributes: true, subtree: true, attributeFilter: ["data-mode"] });
  new MutationObserver(resize).observe(host, { attributes: true, attributeFilter: ["data-view"] });

  const requestedSources = new Set<string>();
  const syncSource = (): void => {
    const file = activeFile();
    const ext = file.endsWith(".md") ? "ruletree.md" : "ruletree";
    const href = file ? `/trees/${encodeURIComponent(file)}` : "#";
    for (const id of ["download-tree", "source-download"]) {
      const link = byId<HTMLAnchorElement>(id);
      if (!link) continue;
      link.href = href;
      setLabel(link, t(currentLang(), "game.download", { ext }));
    }
    if (sourceText) sourceText.textContent = activeText();
    // The source block follows the tree, one file at a time.
    const code = currentLang();
    const localized = files[code];
    if (!localized || texts[code] || requestedSources.has(code)) return;
    requestedSources.add(code);
    void fetch(`/trees/${encodeURIComponent(localized)}`)
      .then((response) => (response.ok ? response.text() : undefined))
      .then((text) => {
        if (text === undefined) return;
        texts[code] = text;
        if (sourceText && currentLang() === code) sourceText.textContent = text;
      })
      .catch(() => undefined);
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
    const title = hasTranslation ? info.title || baseTitle : baseTitle;
    const titleNode = byId("pq-game-title");
    if (titleNode) titleNode.textContent = title;
    const crumb = byId("pq-game-crumb");
    if (crumb) crumb.textContent = title;
    const coverImg = byId<HTMLImageElement>("pq-game-cover-img");
    if (coverImg) coverImg.alt = t(next, "game.coverAlt", { title });
    for (const trigger of document.querySelectorAll<HTMLElement>("[data-feedback-tree]")) {
      trigger.dataset.feedbackTree = title;
    }
    const printTitle = byId("print-title");
    if (printTitle) printTitle.textContent = title;
    const printSummary = byId("print-summary");
    if (printSummary && meta) {
      printSummary.textContent = `${humanRange(meta.players)} ${t(next, "filter.players").toLowerCase()} · ${humanRange(meta.time)} ${t(next, "game.min")} · ${t(next, `filter.${meta.complexity}`)}`;
    }
    document.title = `${title} - Pandaqi Rules Aid`;
    setMetaDescription(info.description);
    const complexity = byId("pq-game-complexity");
    if (complexity && meta?.complexity) complexity.textContent = t(next, `filter.${meta.complexity}`);
    const tags = byId("pq-game-tags");
    if (tags) {
      tags.replaceChildren(
        ...(info.tags ?? []).map((tag: string) => {
          const span = document.createElement("span");
          span.className = "tag";
          span.textContent = translateTag(next, tag);
          return span;
        }),
      );
    }
    const langNote = byId("pq-tree-lang-note");
    if (langNote) langNote.hidden = next === "en" || hasTranslation;
    for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-related-slug]")) {
      const related = meta?.related?.find((item) => item.slug === link.dataset.relatedSlug);
      const relatedTitle = related?.titles[next] ?? related?.titles.en;
      const label = link.querySelector<HTMLElement>(".related-title");
      if (relatedTitle && label) label.textContent = relatedTitle;
    }
    syncDetail();
    syncSource();
    printing.refresh(next);
    setLabel(edit, t(next, stopEditing ? "game.done" : "game.edit"));
  };

  syncSource();
  applyLanguage(currentLang());

  for (const [level, button] of detailButtons) {
    button?.addEventListener("click", () => {
      if (tree.detail === level) return;
      tree.setDetail(level);
      syncDetail();
    });
  }

  // The options menu closes after a choice, on Escape and on an outside tap.
  const menu = byId<HTMLDetailsElement>("game-menu");
  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (menu?.open && (!menu.contains(target) || target.closest(".action-item"))) menu.open = false;
  });
  menu?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });

  byId<HTMLButtonElement>("play-tree")?.addEventListener("click", () => {
    if (tree.detail !== "full") {
      tree.setDetail("full");
      syncDetail();
    }
    tree.play();
    say(t(currentLang(), "status.walk"));
  });

  byId<HTMLButtonElement>("save-tree")?.addEventListener("click", () => {
    void tree.downloadPNG().then(() => say(t(currentLang(), "status.saved")));
  });

  byId<HTMLButtonElement>("copy-source")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(activeText());
      say(t(currentLang(), "status.copied"));
    } catch {
      say(t(currentLang(), "status.copyFailed"));
    }
  });

  const endEditing = (): void => {
    const stop = stopEditing;
    stopEditing = undefined;
    stop?.();
    document.body.classList.remove("is-editing");
    setLabel(edit, t(currentLang(), "game.edit"));
    syncDetail();
    say(t(currentLang(), "status.editing"));
  };

  // The editor panel has its own Done button.
  new MutationObserver(() => {
    if (stopEditing && !host.hasAttribute("data-editing")) endEditing();
  }).observe(host, { attributes: true, attributeFilter: ["data-editing"] });

  edit?.addEventListener("click", async () => {
    if (stopEditing) {
      endEditing();
      return;
    }
    edit.disabled = true;
    say(t(currentLang(), "status.loadingEditor"));
    try {
      const module = (await import("../../src/entries/editor")) as unknown as EditorModule;
      if (typeof module.enableEditing !== "function") {
        say(t(currentLang(), "status.noEditor"));
        return;
      }
      // Editing happens on the whole tree, with room for the editor panel.
      if (tree.detail !== "full") tree.setDetail("full");
      const slug = meta?.slug ?? location.pathname;
      const editor = module.enableEditing(tree, {
        docKey: `${slug}:${currentLang()}`,
        storage: true,
      });
      stopEditing = () => {
        editor.destroy?.();
      };
      editor.enable?.();
      document.body.classList.add("is-editing");
      syncDetail();
      sizeToTree();
      host.scrollIntoView({ block: "start" });
      setLabel(edit, t(currentLang(), "game.done"));
      say(t(currentLang(), "status.editing"));
    } catch {
      say(t(currentLang(), "status.editorFailed"));
    } finally {
      edit.disabled = false;
    }
  });

  onLanguage((next) => {
    // The editor holds the text of one language.
    if (stopEditing) endEditing();
    tree.setLocale(next);
    applyLanguage(next);
  });

}
