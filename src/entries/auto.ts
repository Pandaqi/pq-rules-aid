import { RulesAid, type RulesAidOptions } from "../presets/rules-aid";
import type { Direction, Format } from "../model/types";
import { defineRulesAidElement, RulesAidElement } from "../element/rules-aid";
export { RulesAidElement, defineRulesAidElement } from "../element/rules-aid";

export interface MountOptions {
  /** Called when one host fails, instead of throwing out of the whole scan. */
  onError?: (error: unknown, element: HTMLElement) => void;
  /**
   * The rulebook adapter mounts inside a scoped root that normal page code
   * must skip. `force` bypasses only the rulebook skip.
   */
  force?: boolean;
  /** Extra options for programmatic hosts. Custom elements use their attributes. */
  tree?: Partial<RulesAidOptions>;
}

/** pq-rulebook replaces its source content; only the adapter may mount there. */
const SKIP_INSIDE = "#rulebook-content, .rulebook-shell";
const HARD_SKIP = "pre, code, [data-rules-aid-skip]";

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

function dataOptions(element: HTMLElement, src: string | undefined): RulesAidOptions {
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
    voice: booleanOf(dataset.voice, false),
    height: dataset.height,
    title: dataset.title,
    settingsKey: src,
    silentErrors: element.hasAttribute("data-silent-errors"),
  };
}

function mountDataHost(
  element: HTMLElement,
  options: MountOptions,
): RulesAid | undefined {
  const src = element.dataset.src;
  const text = element.textContent ?? "";
  const format = formatOf(element.dataset.format);
  const filename = element.dataset.rulesAid || src;
  const tree = new RulesAid(element, {
    ...options.tree,
    ...dataOptions(element, src),
    src,
    text: text.trim() ? text : undefined,
    filename,
    format,
  });
  element.dataset.pqMounted = "";
  return tree;
}

function mountCustomElement(
  element: RulesAidElement,
  options: MountOptions,
): RulesAid | undefined {
  defineRulesAidElement(element.ownerDocument.defaultView?.customElements);
  if (options.force) element.setAttribute("data-rules-aid-force", "");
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
    // RulesAid already showed the inline message; the host can opt out by
    // clearing it after the promise settles. The element handles that path.
  }
  return tree;
}

/**
 * Mount every `[data-rules-aid]` and `<pq-rules-aid>` under `root` once. Safe to
 * call more than once; mounted hosts keep `data-pq-mounted`.
 */
export function mountAll(
  root?: ParentNode,
  options: MountOptions = {},
): RulesAid[] {
  const scope = root ?? (globalThis as { document?: Document }).document;
  if (!scope) return [];
  const trees: RulesAid[] = [];
  const found = scope.querySelectorAll<HTMLElement>("[data-rules-aid], pq-rules-aid");
  for (const element of found) {
    if (element.hasAttribute("data-pq-mounted")) continue;
    if (shouldSkip(element, options.force === true)) continue;
    try {
      const tree =
        element.tagName.toLowerCase() === "pq-rules-aid"
          ? mountCustomElement(element as RulesAidElement, options)
          : mountDataHost(element, options);
      if (tree) trees.push(tree);
    } catch (error) {
      options.onError?.(error, element);
    }
  }
  return trees;
}

if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
  defineRulesAidElement();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mountAll(), { once: true });
  } else {
    mountAll();
  }
}
