import type { Direction, NodeId } from "../../model/types";
import { getStart, nodeById } from "../../model/doc";
import { isTextField } from "../dom";
import { windowOf, clamp, ZOOM_MAX, ZOOM_MIN, type DiagramCore } from "./core";
import { activateNode, closeDetail, focusNode, select, setHover } from "./selection";
import { applyViewport, centerOn, fit as fitViewport, zoomBy } from "./viewport";
import { showNotice } from "./chrome";
import { rotate, setSettingsOpen, toggleFullscreen } from "./actions";

export function attachPointer(core: DiagramCore): void {
  const signal = core.abort.signal;
  core.canvas.addEventListener("click", (event) => onCanvasClick(core, event), { signal });
  core.canvas.addEventListener("pointerover", (event) => onPointerOver(core, event), {
    signal,
  });
  core.canvas.addEventListener("pointerout", (event) => onPointerOut(core, event), {
    signal,
  });
  core.canvas.addEventListener("pointerdown", (event) => onPointerDown(core, event), {
    signal,
  });
  core.canvas.addEventListener("pointermove", (event) => onPointerMove(core, event), {
    signal,
  });
  core.canvas.addEventListener("pointerup", (event) => onPointerUp(core, event), {
    signal,
  });
  core.canvas.addEventListener("pointercancel", (event) => onPointerUp(core, event), {
    signal,
  });
  core.canvas.addEventListener("wheel", (event) => onWheel(core, event), {
    passive: false,
    signal,
  });
  core.element.addEventListener("focusin", (event) => onFocusIn(core, event), { signal });
  core.element.addEventListener("focusout", (event) => onFocusOut(core, event), { signal });
}

function onWheel(core: DiagramCore, event: WheelEvent): void {
  if (!(event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  const rect = core.canvas.getBoundingClientRect();
  zoomBy(core, Math.exp(-event.deltaY * 0.0015), {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  });
}

function onPointerDown(core: DiagramCore, event: PointerEvent): void {
  const target = event.target as Element | null;
  if (
    target?.closest(
      ".pq-node, .pq-edge, .pq-edge-label, .pq-detail, .pq-settings, .pq-walk, .pq-toolbar",
    )
  ) {
    // A line must keep its own click target: panning here captures the
    // pointer and turns a line click into a canvas click.
    return;
  }
  if (event.pointerType === "touch") {
    core.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (core.pointers.size === 2 && core.fullscreen) {
      const [a, b] = [...core.pointers.values()];
      const rect = core.canvas.getBoundingClientRect();
      core.pinch = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        zoom: core.state.zoom,
        panX: core.state.pan.x,
        panY: core.state.pan.y,
        centerX: (a.x + b.x) / 2 - rect.left,
        centerY: (a.y + b.y) / 2 - rect.top,
      };
      core.drag = undefined;
      return;
    }
    if (!core.fullscreen) return;
  }
  if (event.button !== 0 && event.pointerType === "mouse") return;
  core.suppressClick = false;
  core.drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    panX: core.state.pan.x,
    panY: core.state.pan.y,
    moved: false,
  };
  core.canvas.setPointerCapture?.(event.pointerId);
  core.canvas.classList.add("is-panning");
  event.preventDefault();
}

function onPointerMove(core: DiagramCore, event: PointerEvent): void {
  if (core.pointers.has(event.pointerId)) {
    core.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }
  if (core.pinch && core.pointers.size >= 2 && core.layoutResult) {
    const [a, b] = [...core.pointers.values()];
    const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const zoom = clamp(
      core.pinch.zoom * (distance / Math.max(1, core.pinch.distance)),
      ZOOM_MIN,
      ZOOM_MAX,
    );
    const rect = core.canvas.getBoundingClientRect();
    const centerX = (a.x + b.x) / 2 - rect.left;
    const centerY = (a.y + b.y) / 2 - rect.top;
    const bounds = core.layoutResult.bounds;
    const graphX = (core.pinch.centerX - core.pinch.panX) / core.pinch.zoom + bounds.x;
    const graphY = (core.pinch.centerY - core.pinch.panY) / core.pinch.zoom + bounds.y;
    core.state.zoom = zoom;
    core.state.pan = {
      x: centerX - (graphX - bounds.x) * zoom,
      y: centerY - (graphY - bounds.y) * zoom,
    };
    core.state.userZoomed = true;
    applyViewport(core);
    event.preventDefault();
    return;
  }
  if (!core.drag || core.drag.id !== event.pointerId) return;
  const dx = event.clientX - core.drag.x;
  const dy = event.clientY - core.drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) core.drag.moved = true;
  core.state.pan = { x: core.drag.panX + dx, y: core.drag.panY + dy };
  core.state.userZoomed = true;
  applyViewport(core);
  event.preventDefault();
}

function onPointerUp(core: DiagramCore, event: PointerEvent): void {
  core.pointers.delete(event.pointerId);
  if (core.pinch && core.pointers.size < 2) core.pinch = undefined;
  if (core.drag?.id !== event.pointerId) return;
  core.canvas.releasePointerCapture?.(event.pointerId);
  core.canvas.classList.remove("is-panning");
  if (core.drag.moved) {
    core.suppressClick = true;
    windowOf(core).setTimeout(() => {
      core.suppressClick = false;
    }, 0);
  }
  core.drag = undefined;
}

function onCanvasClick(core: DiagramCore, event: MouseEvent): void {
  if (core.suppressClick) return;
  const target = event.target as Element | null;
  if (target?.closest(".pq-detail, .pq-settings, .pq-walk, .pq-toolbar")) return;
  const node = target?.closest<SVGGElement>(".pq-node");
  if (node?.dataset.nodeId) {
    activateNode(core, node.dataset.nodeId);
    return;
  }
  const label = target?.closest<SVGGElement>(".pq-edge-label");
  if (label?.dataset.edgeLabelTo) {
    select(core, label.dataset.edgeLabelTo);
    centerOn(core, label.dataset.edgeLabelTo);
    return;
  }
  const edge = target?.closest<SVGGElement>(".pq-edge");
  if (edge && core.state.mode === "read") {
    inspectEdge(core, edge);
    return;
  }
  if (target?.closest(".pq-node, .pq-edge-label")) return;
  core.inspectedEdge?.classList.remove("is-inspected");
  core.inspectedEdge = undefined;
  closeDetail(core, false);
  select(core, null);
  core.detailPinned = false;
}

/** Read mode: click a line to inspect the link between its two nodes. */
function inspectEdge(core: DiagramCore, group: SVGGElement): void {
  const fromId = group.dataset.edgeFrom;
  const toId = group.dataset.edgeTo;
  const from = fromId ? nodeById(core.doc, fromId) : undefined;
  const to = toId ? nodeById(core.doc, toId) : undefined;
  if (!from || !to) return;
  core.inspectedEdge?.classList.remove("is-inspected");
  core.inspectedEdge = group;
  group.classList.add("is-inspected");
  const edge = core.doc.edges.find(
    (candidate) => candidate.from === from.id && candidate.to === to.id,
  );
  const label = edge?.label ? `${edge.label}: ` : "";
  showNotice(core, `${label}${from.text} → ${to.text}`);
}

function onPointerOver(core: DiagramCore, event: PointerEvent): void {
  if (core.state.mode !== "read") return;
  const target = (event.target as Element | null)?.closest<SVGGElement>(".pq-node");
  const id = target?.dataset.nodeId;
  if (!id || id === core.hoverId) return;
  setHover(core, id);
}

function onPointerOut(core: DiagramCore, event: PointerEvent): void {
  const target = (event.target as Element | null)?.closest<SVGGElement>(".pq-node");
  if (!target) return;
  const next = (event.relatedTarget as Element | null)?.closest<SVGGElement>(".pq-node");
  if (next === target) return;
  setHover(core, null);
}

function onFocusIn(core: DiagramCore, event: FocusEvent): void {
  if (core.state.mode !== "read") return;
  const target = (event.target as Element | null)?.closest<SVGGElement>(".pq-node");
  const id = target?.dataset.nodeId;
  if (id) setHover(core, id);
}

function onFocusOut(core: DiagramCore, event: FocusEvent): void {
  const target = (event.target as Element | null)?.closest<SVGGElement>(".pq-node");
  if (!target) return;
  const next = event.relatedTarget as Node | null;
  if (next && (target.contains(next) || core.detail.element.contains(next))) return;
  setHover(core, null);
}

export function attachKeyboard(core: DiagramCore): void {
  const signal = core.abort.signal;
  core.element.addEventListener("keydown", (event) => onKeyDown(core, event), {
    signal,
  });
  windowOf(core).addEventListener("keydown", (event) => onGlobalKeyDown(core, event), {
    signal,
  });
}

function onKeyDown(core: DiagramCore, event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  const target = event.target as Element | null;
  if (isTextField(target)) {
    if (event.key === "Escape" && target?.closest(".pq-settings")) {
      setSettingsOpen(core, false);
    }
    return;
  }
  if (target?.closest(".pq-toolbar")) return;
  if (event.key === "Escape") {
    if (core.state.settingsOpen) {
      setSettingsOpen(core, false);
      event.preventDefault();
    } else if (core.detail.isOpen) {
      closeDetail(core, true);
      event.preventDefault();
    } else if (core.state.selected && core.state.mode === "read") {
      select(core, null);
      event.preventDefault();
    } else if (core.fullscreen) {
      toggleFullscreen(core);
      event.preventDefault();
    }
    return;
  }
  const nodeElement = target?.closest<SVGGElement>(".pq-node");
  if (nodeElement?.dataset.nodeId) {
    const id = nodeElement.dataset.nodeId;
    const arrows: Record<string, Direction> = {
      ArrowDown: "down",
      ArrowUp: "up",
      ArrowLeft: "left",
      ArrowRight: "right",
    };
    const direction = arrows[event.key];
    if (direction) {
      event.preventDefault();
      navigate(core, id, direction);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const start = getStart(core.doc)?.id;
      if (start) focusNode(core, start);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activateNode(core, id);
      return;
    }
  }
  if (event.key === "r" || event.key === "R") {
    event.preventDefault();
    rotate(core);
    return;
  }
  if (event.key === "+" || event.key === "=") {
    event.preventDefault();
    zoomBy(core, 1.25);
    return;
  }
  if (event.key === "-" || event.key === "_") {
    event.preventDefault();
    zoomBy(core, 0.8);
    return;
  }
  if (event.key === "0") {
    event.preventDefault();
    fitViewport(core, { minScale: 0.2 });
  }
}

/** Escape also works when focus stayed on the page body after a pointer click. */
function onGlobalKeyDown(core: DiagramCore, event: KeyboardEvent): void {
  if (event.defaultPrevented || event.key !== "Escape") return;
  if (isTextField(event.target)) return;
  if (core.detail.isOpen) {
    closeDetail(core, true);
    event.preventDefault();
  } else if (core.state.selected && core.state.mode === "read") {
    select(core, null);
    event.preventDefault();
  } else if (core.fullscreen) {
    toggleFullscreen(core);
    event.preventDefault();
  }
}

function navigate(core: DiagramCore, from: NodeId, direction: Direction): void {
  if (!core.layoutResult) return;
  const boxes = core.layoutResult.boxes;
  const current = boxes.get(from);
  if (!current) return;
  const bounds = core.layoutResult.bounds;
  const center = (box: { x: number; y: number; w: number; h: number }) => ({
    x: box.x + box.w / 2 - bounds.x,
    y: box.y + box.h / 2 - bounds.y,
  });
  const origin = center(current);
  const wanted = {
    down: { x: 0, y: 1 },
    up: { x: 0, y: -1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[direction];
  let best: { id: NodeId; score: number } | undefined;
  for (const [id, box] of boxes) {
    if (id === from) continue;
    const point = center(box);
    const dx = point.x - origin.x;
    const dy = point.y - origin.y;
    const length = Math.hypot(dx, dy);
    if (!length) continue;
    const dot = (dx * wanted.x + dy * wanted.y) / length;
    if (dot < 0.5) continue;
    const score = length + (1 - dot) * 120;
    if (!best || score < best.score) best = { id, score };
  }
  if (best) focusNode(core, best.id);
}
