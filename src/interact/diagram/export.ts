import {
  downloadBlob,
  exportPngBlob,
  exportSvgString,
  nameFor,
  preparePrint,
  printTree,
} from "../../render";
import { t, titleText, token, windowOf, type DiagramCore } from "./core";
import { showError } from "./chrome";
import { setView } from "./present";

export function print(core: DiagramCore): void {
  if (!core.svg) return;
  if (core.state.view !== "tree") setView(core, "tree");
  const restore = temporaryFullView(core);
  const cleanup = (): void => {
    restore();
    windowOf(core).removeEventListener("afterprint", cleanup);
  };
  windowOf(core).addEventListener("afterprint", cleanup);
  try {
    printTree(core.element, core.svg, core.state.direction, { messages: core.messages });
  } catch (error) {
    cleanup();
    throw error;
  }
}

/**
 * The browser's own print command skips `print()`. Fit the whole tree to the
 * page here too, so Ctrl+P never prints a cropped canvas.
 */
export function watchBrowserPrint(core: DiagramCore): void {
  const view = windowOf(core);
  view.addEventListener(
    "beforeprint",
    () => {
      if (!core.svg || core.element.classList.contains("pq-printing")) return;
      const restore = temporaryFullView(core);
      preparePrint(core.element, core.svg, core.state.direction, { messages: core.messages });
      view.addEventListener("afterprint", restore, { once: true });
    },
    { signal: core.abort.signal },
  );
}

export function downloadSVG(core: DiagramCore): void {
  if (!core.svg) return;
  const previous = temporaryFullView(core);
  try {
    const markup = exportSvgString(core.svg, { background: surfaceColor(core) });
    const filename = `${nameFor(titleText(core))}.svg`;
    downloadBlob(
      new Blob([markup], { type: "image/svg+xml;charset=utf-8" }),
      filename,
    );
  } finally {
    previous();
  }
}

export async function downloadPNG(core: DiagramCore): Promise<void> {
  if (!core.svg) return;
  const previous = temporaryFullView(core);
  try {
    const blob = await exportPngBlob(core.svg, {
      background: surfaceColor(core),
      scale: 2,
    });
    downloadBlob(blob, `${nameFor(titleText(core))}.png`);
  } catch (error) {
    const message = error instanceof Error ? error.message : t(core, "error.export");
    showError(core, message);
  } finally {
    previous();
  }
}

function surfaceColor(core: DiagramCore): string {
  const value = token(core, "--pq-tree-surface").trim();
  if (!value.includes("light-dark(")) return value || "#ffffff";
  return windowOf(core).getComputedStyle(core.element).backgroundColor || "#ffffff";
}

function temporaryFullView(core: DiagramCore): () => void {
  if (!core.svg || !core.layoutResult) return () => undefined;
  const svg = core.svg;
  const viewport = core.viewport;
  const viewBox = svg.getAttribute("viewBox");
  const transform = viewport?.getAttribute("transform") ?? null;
  const bounds = core.layoutResult.bounds;
  viewport?.removeAttribute("transform");
  svg.setAttribute("viewBox", `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
  return () => {
    if (viewBox) svg.setAttribute("viewBox", viewBox);
    if (transform !== null) viewport?.setAttribute("transform", transform);
    else viewport?.removeAttribute("transform");
  };
}
