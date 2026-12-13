import type { NodeId } from "../../../model/types";
import type { Measure } from "../../../layout/contract";
import { estimateTextWidth } from "../../../render";
import { localeInfo } from "../../../i18n/registry";
import { normalizeLocale } from "../../../i18n/direction";
import type { DiagramState, NodeElement } from "./types";

/** The window that owns the host document, also in a test or an iframe. */
export function windowOf(source: { document: Document }): Window {
  return source.document.defaultView ?? (globalThis as unknown as Window);
}

/** The rendered group for one node, or null when it is not on screen. */
export function nodeElement(
  source: Pick<DiagramState, "svg">,
  id: NodeId,
): NodeElement | null {
  if (!source.svg) return null;
  for (const element of source.svg.querySelectorAll<NodeElement>(".pq-node")) {
    if (element.dataset.nodeId === id) return element;
  }
  return null;
}

/** Write the active language and direction on the host, unless it set its own. */
export function applyHostLanguage(core: DiagramState): void {
  const code = normalizeLocale(core.settings.locale || core.messages.locale || "en");
  core.element.setAttribute("lang", code);
  const dir =
    core.options.dir ??
    localeInfo[code]?.dir ??
    (normalizeLocale(core.messages.locale) === code ? core.messages.dir : "ltr");
  core.element.setAttribute("dir", dir);
}

/** The host name: an explicit title, the document title, else the UI label. */
export function updateHostLabel(core: DiagramState): void {
  const label =
    core.options.title ?? core.doc.meta.title ?? core.messages.ui.treeLabel ?? "";
  if (label) core.element.setAttribute("aria-label", label);
  else core.element.removeAttribute("aria-label");
}

/** A canvas measurer with a small cache; the DOM fallback is approximate. */
export function createMeasure(
  document: Document,
  cache: Map<string, number>,
): Measure {
  let context: CanvasRenderingContext2D | null = null;
  try {
    const canvas = document.createElement("canvas");
    if (typeof canvas.getContext === "function") {
      context = canvas.getContext("2d") as CanvasRenderingContext2D | null;
    }
  } catch {
    context = null;
  }
  if (!context) {
    return (text, style) =>
      estimateTextWidth(text, style.fontSize) * (style.fontWeight >= 600 ? 1.08 : 1);
  }
  return (text, style) => {
    if (!text) return 0;
    const key = `${style.fontFamily}|${style.fontSize}|${style.fontWeight}|${text}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    context.font = `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;
    const width = context.measureText(text).width;
    if (cache.size > 4000) cache.clear();
    cache.set(key, width);
    return width;
  };
}

export function canvasWidth(source: Pick<DiagramCoreLike, "canvas" | "element">): number {
  return Math.max(1, source.canvas.clientWidth || source.element.clientWidth || 800);
}

export function canvasHeight(source: Pick<DiagramCoreLike, "canvas">): number {
  return Math.max(1, source.canvas.clientHeight || 560);
}

interface DiagramCoreLike {
  canvas: HTMLDivElement;
  element: HTMLElement;
}
