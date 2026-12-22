import type { Direction } from "../model/types";
import type { Messages } from "../i18n/types";

/** A4 at 96 dpi with 10 mm margins. */
const PAGE = {
  portrait: { w: 718, h: 1047 },
  landscape: { w: 1047, h: 718 },
};

export interface PrintOptions {
  messages?: Partial<Messages>;
  /** Test hook. */
  window?: Window;
}

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function readViewBox(svg: SVGSVGElement): ViewBox {
  const base = svg.viewBox?.baseVal;
  if (base && base.width > 0 && base.height > 0) {
    return { x: base.x, y: base.y, w: base.width, h: base.height };
  }
  const raw = svg.getAttribute("viewBox") ?? "";
  const parts = raw.trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts.every(Number.isFinite)) {
    return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
  }
  return { x: 0, y: 0, w: 0, h: 0 };
}

/**
 * Size one tree for one A4 page. A tree that needs a scale below 0.55 gets a
 * visible hint. The caller opens the dialog; `afterprint` restores the screen.
 * Returns the scale that was used, or 0 when there is nothing to size.
 */
export function preparePrint(
  container: HTMLElement,
  svg: SVGSVGElement,
  direction: Direction,
  options: PrintOptions = {},
): number {
  const document = container.ownerDocument;
  const view = options.window ?? document?.defaultView ?? undefined;
  if (!view) return 0;
  const box = readViewBox(svg);
  if (!box.w || !box.h) return 0;

  const landscape = direction === "left" || direction === "right";
  const page = landscape ? PAGE.landscape : PAGE.portrait;
  const scale = Math.min(page.w / box.w, page.h / box.h, 1);

  const hintText =
    options.messages?.strings?.["print.large"] ?? options.messages?.ui?.printHint ?? "";
  if (scale < 0.55 && hintText) {
    let hint = container.querySelector<HTMLElement>(".pq-print-hint");
    if (!hint) {
      hint = document.createElement("p");
      hint.className = "pq-print-hint";
      container.append(hint);
    }
    hint.textContent = hintText;
  }

  const previous = {
    width: svg.style.width,
    height: svg.style.height,
    maxWidth: svg.style.maxWidth,
    widthAttr: svg.getAttribute("width"),
    heightAttr: svg.getAttribute("height"),
  };
  const widthMm = (box.w * scale * 25.4) / 96;
  const heightMm = (box.h * scale * 25.4) / 96;
  svg.style.width = `${widthMm.toFixed(1)}mm`;
  svg.style.height = `${heightMm.toFixed(1)}mm`;
  svg.style.maxWidth = "none";

  container.classList.add("pq-printing");

  let pageStyle = document.getElementById("pq-print-page");
  if (!pageStyle) {
    pageStyle = document.createElement("style");
    pageStyle.id = "pq-print-page";
    document.head.append(pageStyle);
  }
  pageStyle.textContent = `@page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 10mm; }`;

  const cleanup = (): void => {
    container.classList.remove("pq-printing");
    svg.style.width = previous.width;
    svg.style.height = previous.height;
    svg.style.maxWidth = previous.maxWidth;
    if (previous.widthAttr === null) svg.removeAttribute("width");
    else svg.setAttribute("width", previous.widthAttr);
    if (previous.heightAttr === null) svg.removeAttribute("height");
    else svg.setAttribute("height", previous.heightAttr);
    container.querySelector(".pq-print-hint")?.remove();
    if (pageStyle) pageStyle.remove();
    view.removeEventListener("afterprint", cleanup);
  };

  view.addEventListener("afterprint", cleanup, { once: true });
  return scale;
}

/** Print one tree on one A4 page and return the scale that was used. */
export function printTree(
  container: HTMLElement,
  svg: SVGSVGElement,
  direction: Direction,
  options: PrintOptions = {},
): number {
  const view = options.window ?? container.ownerDocument?.defaultView ?? undefined;
  const scale = preparePrint(container, svg, direction, options);
  if (!view || !scale) return scale;
  try {
    view.print();
  } catch {
    view.dispatchEvent(new (view as Window & typeof globalThis).Event("afterprint"));
  }
  return scale;
}
