/**
 * SVG and PNG export. The SVG is self-contained for text: computed paints and
 * fonts become attributes, so the file does not depend on style.css.
 */
const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

const STYLE_PROPERTIES = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "letter-spacing",
  "text-transform",
  "text-anchor",
  "dominant-baseline",
  "rx",
  "ry",
];

export interface SvgExportOptions {
  /** The page colour behind the tree. Default is white. */
  background?: string;
}

export interface PngExportOptions extends SvgExportOptions {
  /** Device scale. Default 2. The result is capped at 4096 px. */
  scale?: number;
}

export class PngExportError extends Error {
  readonly code: "tainted" | "unsupported" | "empty";

  constructor(code: "tainted" | "unsupported" | "empty", message: string) {
    super(message);
    this.name = "PngExportError";
    this.code = code;
  }
}

function readViewBox(svg: SVGSVGElement): { x: number; y: number; w: number; h: number } {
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

function presentationValue(property: string, value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "auto" || trimmed === "normal") return undefined;
  if (property === "rx" || property === "ry") return trimmed.replace(/px$/, "");
  if (
    property === "stroke-width" ||
    property === "font-size" ||
    property === "stroke-dasharray"
  ) {
    return trimmed.replace(/px/g, "");
  }
  return trimmed;
}

/** Clone the SVG, inline computed paint/font values and add a background. */
export function exportSvgString(svg: SVGSVGElement, options: SvgExportOptions = {}): string {
  const document = svg.ownerDocument;
  const view = document?.defaultView;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", SVG_NS);
  clone.setAttribute("xmlns:xlink", XLINK_NS);

  const sourceList = [svg, ...Array.from(svg.querySelectorAll("*"))];
  const cloneList = [clone, ...Array.from(clone.querySelectorAll("*"))];
  if (view) {
    for (let index = 0; index < sourceList.length && index < cloneList.length; index++) {
      const source = sourceList[index];
      const target = cloneList[index] as Element;
      let computed: CSSStyleDeclaration;
      try {
        computed = view.getComputedStyle(source);
      } catch {
        continue;
      }
      for (const property of STYLE_PROPERTIES) {
        const value = presentationValue(property, computed.getPropertyValue(property));
        if (value) target.setAttribute(property, value);
      }
    }
  }

  // Editing handles are not part of the tree.
  for (const extra of clone.querySelectorAll(
    ".pq-link-handle, .pq-resize-handle, .pq-edge-hit, .pq-editor-link-line",
  )) {
    extra.remove();
  }

  const box = readViewBox(svg);
  clone.setAttribute("width", String(box.w));
  clone.setAttribute("height", String(box.h));
  const background = document.createElementNS(SVG_NS, "rect");
  background.setAttribute("class", "pq-export-bg");
  background.setAttribute("x", String(box.x));
  background.setAttribute("y", String(box.y));
  background.setAttribute("width", String(box.w));
  background.setAttribute("height", String(box.h));
  background.setAttribute("fill", options.background ?? "#ffffff");
  const firstLayer = clone.querySelector(".pq-groups");
  if (firstLayer?.parentNode) firstLayer.parentNode.insertBefore(background, firstLayer);
  else clone.insertBefore(background, clone.firstChild);

  const XML = view?.XMLSerializer ?? (globalThis as { XMLSerializer?: typeof XMLSerializer }).XMLSerializer;
  if (XML) return new XML().serializeToString(clone);
  return clone.outerHTML;
}

export function nameFor(title: string | undefined): string {
  const source = (title ?? "ruletree")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return source || "rules-aid";
}

export function downloadBlob(blob: Blob, filename: string, window?: Window): void {
  const view = window ?? (globalThis as { window?: Window }).window;
  const document = view?.document ?? (globalThis as { document?: Document }).document;
  if (!view || !document) return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  view.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** SVG -> Image -> canvas at 2x. Cross-origin images make the canvas tainted. */
export async function exportPngBlob(
  svg: SVGSVGElement,
  options: PngExportOptions = {},
): Promise<Blob> {
  const document = svg.ownerDocument;
  const view = document?.defaultView;
  if (!view) throw new PngExportError("unsupported", "PNG export needs a browser window.");
  const box = readViewBox(svg);
  if (!box.w || !box.h) throw new PngExportError("empty", "The tree has no size.");
  const scale = options.scale ?? 2;
  const width = Math.max(1, Math.min(4096, Math.round(box.w * scale)));
  const height = Math.max(1, Math.min(4096, Math.round(box.h * scale)));

  const xml = exportSvgString(svg, options);
  const source = new view.Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(source);
  try {
    const image = new view.Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new PngExportError("unsupported", "The SVG could not be loaded."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new PngExportError("unsupported", "Canvas 2D is not available.");
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new PngExportError("tainted", "PNG blocked by a remote image; use SVG."));
        }, "image/png");
      } catch (error) {
        if (error instanceof Error && error.name === "SecurityError") {
          reject(new PngExportError("tainted", "PNG blocked by a remote image; use SVG."));
        } else {
          reject(error);
        }
      }
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
