import type { NodeId } from "../../model/types";
import { getStart } from "../../model/doc";
import {
  clamp,
  windowOf,
  ZOOM_MAX,
  ZOOM_MIN,
  type DiagramCore,
} from "./core";

/** Fit the whole tree on the canvas. A manual zoom is kept until asked again. */
export function fit(
  core: DiagramCore,
  options: { maxScale?: number; minScale?: number } = {},
): void {
  if (!core.layoutResult || !core.svg) return;
  // Walking is about one step: an automatic refit must not shrink it to a speck.
  const step = core.state.mode === "walk" ? core.state.walk?.current : undefined;
  if (step && options.maxScale === undefined) {
    core.state.userZoomed = false;
    centerOn(core, step);
    return;
  }
  const width = canvasWidth(core);
  const height = canvasHeight(core);
  const bounds = core.layoutResult.bounds;
  const maxScale = options.maxScale ?? 1;
  const fitted = Math.min(
    width / Math.max(1, bounds.w),
    height / Math.max(1, bounds.h),
    maxScale,
  );
  const zoom = clamp(fitted, options.minScale ?? ZOOM_MIN, ZOOM_MAX);
  core.state.zoom = zoom;
  const focusId = core.state.walk?.current ?? getStart(core.doc)?.id;
  const focus = focusId ? core.layoutResult.boxes.get(focusId) : undefined;
  if (zoom > fitted && focus) {
    // The readability floor made the tree larger than the canvas. Keep the
    // full width when it fits and put the current step, or the start, at the
    // top-left of the overflowing direction.
    const margin = 24;
    const scaledW = bounds.w * zoom;
    const scaledH = bounds.h * zoom;
    core.state.pan = {
      x:
        scaledW <= width
          ? (width - scaledW) / 2
          : margin - (focus.x - bounds.x) * zoom,
      y:
        scaledH <= height
          ? margin
          : margin - (focus.y - bounds.y) * zoom,
    };
  } else {
    // A short tree sits near the top, so its first step is visible without
    // scrolling. A tree taller than the canvas stays centred.
    const spare = height - bounds.h * zoom;
    core.state.pan = {
      x: (width - bounds.w * zoom) / 2,
      y: spare > 0 ? Math.min(spare * 0.25, 36) : spare / 2,
    };
  }
  core.state.userZoomed = false;
  applyViewport(core);
}

export function centerOn(core: DiagramCore, id: NodeId, smooth = false): void {
  const box = core.layoutResult?.boxes.get(id);
  if (!box || !core.layoutResult) return;
  const bounds = core.layoutResult.bounds;
  // While walking, the current step is shown at reading size (or as large as it
  // fits), unless the reader chose a zoom themselves.
  if (core.state.mode === "walk" && !core.state.userZoomed) {
    const readable = Math.min(1, (canvasWidth(core) - 32) / box.w, (canvasHeight(core) - 32) / box.h);
    core.state.zoom = clamp(readable, ZOOM_MIN, ZOOM_MAX);
  }
  const zoom = core.state.zoom;
  core.state.pan = {
    x: canvasWidth(core) / 2 - (box.x + box.w / 2 - bounds.x) * zoom,
    y: canvasHeight(core) / 2 - (box.y + box.h / 2 - bounds.y) * zoom,
  };
  applyViewport(core, smooth);
}

export function zoomBy(
  core: DiagramCore,
  factor: number,
  anchor?: { x: number; y: number },
): void {
  if (!core.layoutResult) return;
  const nextZoom = clamp(core.state.zoom * factor, ZOOM_MIN, ZOOM_MAX);
  if (nextZoom === core.state.zoom) return;
  const point = anchor ?? { x: canvasWidth(core) / 2, y: canvasHeight(core) / 2 };
  const bounds = core.layoutResult.bounds;
  const graphX = (point.x - core.state.pan.x) / core.state.zoom + bounds.x;
  const graphY = (point.y - core.state.pan.y) / core.state.zoom + bounds.y;
  core.state.pan = {
    x: point.x - (graphX - bounds.x) * nextZoom,
    y: point.y - (graphY - bounds.y) * nextZoom,
  };
  core.state.zoom = nextZoom;
  core.state.userZoomed = true;
  applyViewport(core);
}

export function applyViewport(core: DiagramCore, smooth = false): void {
  if (!core.viewport || !core.layoutResult) return;
  const { x, y } = core.layoutResult.bounds;
  const { zoom, pan } = core.state;
  core.viewport.setAttribute(
    "transform",
    `translate(${pan.x} ${pan.y}) scale(${zoom}) translate(${-x} ${-y})`,
  );
  if (smooth && core.state.motion === "full") {
    core.viewport.classList.add("is-smooth");
    if (core.smoothTimer) windowOf(core).clearTimeout(core.smoothTimer);
    core.smoothTimer = windowOf(core).setTimeout(() => {
      core.viewport?.classList.remove("is-smooth");
    }, 420);
  }
}

export function canvasWidth(core: DiagramCore): number {
  return Math.max(1, core.canvas.clientWidth || core.element.clientWidth || 800);
}

export function canvasHeight(core: DiagramCore): number {
  return Math.max(1, core.canvas.clientHeight || 560);
}

export function syncSvgSize(core: DiagramCore): void {
  if (!core.svg) return;
  const width = canvasWidth(core);
  const height = canvasHeight(core);
  core.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  core.svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
}
