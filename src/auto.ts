import { GameTree, type GameTreeOptions } from "./presets/game-tree";
import type { Direction, Format } from "./model/types";
import { defineGameTreeElement, GameTreeElement } from "./element/game-tree";
export { GameTreeElement, defineGameTreeElement } from "./element/game-tree";

export interface MountOptions {
  /** Called when one host fails, instead of throwing out of the whole scan. */
  onError?: (error: unknown, element: HTMLElement) => void;
  /**
   * The rulebook adapter mounts inside a scoped root that normal page code
   * must skip. `force` bypasses only the rulebook skip.
   */
  force?: boolean;
  /** Extra options for programmatic hosts. Custom elements use their attributes. */
  tree?: Partial<GameTreeOptions>;
}

/** pq-rulebook replaces its source content; only the adapter may mount there. */
const SKIP_INSIDE = "#rulebook-content, .rulebook-shell";
const HARD_SKIP = "pre, code, [data-gametree-skip]";

function shouldSkip(element: HTMLElement, force: boolean): boolean {
  if (element.closest(HARD_SKIP)) return true;
  return !force && !!element.closest(SKIP_INSIDE);
}

function formatOf(value: string | undefined): Format | undefined {
  return value === "outline" || value === "headings" ? value : undefined;
}

function booleanOf(value: string | undefined, fallback = true): boolean {
  if (value === undefined) return fallback;
  return value !== "false" && value !== "0" && value !== "off";
}

function dataOptions(element: HTMLElement, src: string | undefined): GameTreeOptions {
  const dataset = element.dataset;
  return {
    theme: dataset.theme,
    direction: dataset.direction as Direction | undefined,
    mode: dataset.mode === "walk" ? "walk" : "read",
    view: dataset.view === "list" ? "list" : "tree",
    locale: dataset.locale,
    motion:
      dataset.motion === "full" || dataset.motion === "reduced" || dataset.motion === "none"
        ? dataset.motion
        : "auto",
    toolbar: booleanOf(dataset.toolbar),
    settings: booleanOf(dataset.settings),
    height: dataset.height,
    title: dataset.title,
    settingsKey: src,
    silentErrors: element.hasAttribute("data-silent-errors"),
  };
}

function mountDataHost(
  element: HTMLElement,
  options: MountOptions,
): GameTree | undefined {
  const src = element.dataset.src;
  const text = element.textContent ?? "";
  const format = formatOf(element.dataset.format);
  const filename = element.dataset.gametree || src;
  const tree = new GameTree(element, {
    ...options.tree,
    ...dataOptions(element, src),
  });
  element.dataset.pqMounted = "";
  const silent = element.hasAttribute("data-silent-errors");
  if (text.trim() || !src) {
    tree.setText(text, { filename, format });
    return tree;
  }
  tree.setText("", { filename, format });
  void tree.loadSource(src, { filename: src, format }).catch((error) => {
    if (silent) {
      tree.clearError();
      console.error("[pq-gametrees]", error);
    }
    options.onError?.(error, element);
  });
  return tree;
}

function mountCustomElement(
  element: GameTreeElement,
  options: MountOptions,
): GameTree | undefined {
  defineGameTreeElement(element.ownerDocument.defaultView?.customElements);
  if (options.force) element.setAttribute("data-gametree-force", "");
  if (!element.tree) {
    try {
      element.connectedCallback();
    } catch (error) {
      options.onError?.(error, element);
      return undefined;
    }
  }
  const tree = element.tree;
  if (!tree) return undefined;
  if (element.hasAttribute("data-silent-errors")) {
    // GameTree already showed the inline message; the host can opt out by
    // clearing it after the promise settles. The element handles that path.
  }
  return tree;
}

/**
 * Mount every `[data-gametree]` and `<pq-gametree>` under `root` once. Safe to
 * call more than once; mounted hosts keep `data-pq-mounted`.
 */
export function mountAll(
  root?: ParentNode,
  options: MountOptions = {},
): GameTree[] {
  const scope = root ?? (globalThis as { document?: Document }).document;
  if (!scope) return [];
  const trees: GameTree[] = [];
  const found = scope.querySelectorAll<HTMLElement>("[data-gametree], pq-gametree");
  for (const element of found) {
    if (element.hasAttribute("data-pq-mounted")) continue;
    if (shouldSkip(element, options.force === true)) continue;
    try {
      const tree =
        element.tagName.toLowerCase() === "pq-gametree"
          ? mountCustomElement(element as GameTreeElement, options)
          : mountDataHost(element, options);
      if (tree) trees.push(tree);
    } catch (error) {
      options.onError?.(error, element);
    }
  }
  return trees;
}

if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
  defineGameTreeElement();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mountAll(), { once: true });
  } else {
    mountAll();
  }
}
