/** One game page: mount the tree, follow language, keep the step in the URL. */
import { RulesAid } from "../../src/entries/index";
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

// A full tree may be wider than the canvas. Keep the text readable and let
// the reader pan, instead of shrinking it until the labels are too small.
const FULL_TREE_MIN_SCALE = 0.85;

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
  const tree = new RulesAid(host, {
    text: source,
    src: files.en ? `/trees/${encodeURIComponent(files.en)}` : undefined,
    filename: meta?.file,
    locale: currentLang(),
    theme: currentTreeTheme(),
    direction: "right",
    height: "70vh",
    brief: true,
    persist: false,
    step: initialStep,
    linkForNode,
  });

  // A wide tree is unreadable on a phone. Put the layers on top of each other
  // there; the rotate button still overrides the choice for this visit.
  const narrow = window.matchMedia("(max-width: 720px)");
  const syncDirection = (): void => tree.setDirection(narrow.matches ? "down" : "right");
  narrow.addEventListener("change", syncDirection);
  syncDirection();

  // Some short trees still have four wide choices. A list shows every choice
  // on a phone; Tree view is one click away for readers who want the diagram.
  let autoListChecked = false;
  let autoListed = false;
  const maybeAutoList = (): void => {
    if (autoListChecked || !narrow.matches || !tree.isBrief) return;
    const canvas = host.querySelector<HTMLElement>(".pq-canvas");
    if (!canvas) return;
    const nodes = [...host.querySelectorAll<SVGGElement>(".pq-node")];
    if (!nodes.length) return;
    const box = canvas.getBoundingClientRect();
    const clipped = nodes.some((node) => {
      const rect = node.getBoundingClientRect();
      return rect.left < box.left - 1 || rect.right > box.right + 1;
    });
    autoListChecked = true;
    if (clipped) {
      autoListed = true;
      tree.setView("list");
      tree.setHeight("min(82vh, 600px)");
    }
  };
  tree.on("render", maybeAutoList);
  window.requestAnimationFrame(() => window.requestAnimationFrame(maybeAutoList));

  const status = byId("pq-game-status");
  const say = (message: string): void => {
    if (status) status.textContent = message;
  };
  const detail = byId<HTMLButtonElement>("detail-tree");
  const hint = byId<HTMLElement>("pq-tree-hint");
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

  const syncDetail = (): void => {
    setLabel(detail, t(currentLang(), tree.isBrief ? "game.brief" : "game.full"));
    if (hint) {
      hint.hidden = false;
      hint.textContent = t(currentLang(), tree.isBrief ? "game.shortHint" : "game.fullHint");
    }
    // A short tree looks lost in a full-height canvas. Give the expanded tree
    // the room it needs, and keep the preview compact. A phone list needs more
    // room than the tree preview.
    tree.setHeight(
      autoListed
        ? "min(82vh, 600px)"
        : tree.isBrief
          ? "420px"
          : "min(70vh, 720px)",
    );
  };
  tree.on("settings", syncDetail);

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
    setLabel(edit, t(next, stopEditing ? "game.done" : "game.edit"));
  };

  syncSource();
  applyLanguage(currentLang());

  detail?.addEventListener("click", () => {
    tree.setBrief(!tree.isBrief);
    syncDetail();
    tree.fit({ minScale: tree.isBrief ? undefined : FULL_TREE_MIN_SCALE });
    say(tree.isBrief ? t(currentLang(), "game.shortHint") : "");
  });

  byId<HTMLButtonElement>("play-tree")?.addEventListener("click", () => {
    if (tree.isBrief) {
      tree.setBrief(false);
      syncDetail();
      tree.fit({ minScale: FULL_TREE_MIN_SCALE });
    }
    tree.play();
    say(t(currentLang(), "status.walk"));
  });

  byId<HTMLButtonElement>("print-tree")?.addEventListener("click", () => {
    tree.print();
    say(t(currentLang(), "status.print"));
  });

  byId<HTMLButtonElement>("save-tree")?.addEventListener("click", () => {
    void tree.downloadPNG().then(() => say(t(currentLang(), "status.saved")));
  });

  const themePicker = byId<HTMLSelectElement>("tree-theme");
  if (themePicker) {
    themePicker.value = currentTreeTheme();
    themePicker.addEventListener("change", () => {
      const value = themePicker.value === "playful" ? "playful" : "pandaqi";
      tree.setTheme(value);
      rememberTreeTheme(value);
    });
  }

  byId<HTMLButtonElement>("copy-source")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(activeText());
      say(t(currentLang(), "status.copied"));
    } catch {
      say(t(currentLang(), "status.copyFailed"));
    }
  });

  const endEditing = (): void => {
    stopEditing?.();
    stopEditing = undefined;
    document.body.classList.remove("is-editing");
    setLabel(edit, t(currentLang(), "game.edit"));
    say(t(currentLang(), "status.editing"));
  };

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
      const editor = module.enableEditing(tree, { text: activeText(), storage: true });
      stopEditing = () => {
        editor.disable?.();
      };
      editor.enable?.();
      document.body.classList.add("is-editing");
      setLabel(edit, t(currentLang(), "game.done"));
      say(t(currentLang(), "status.editing"));
    } catch {
      say(t(currentLang(), "status.editorFailed"));
    } finally {
      edit.disabled = false;
    }
  });

  onLanguage((next) => {
    tree.setLocale(next);
    applyLanguage(next);
  });

}
