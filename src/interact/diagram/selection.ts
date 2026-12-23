import type { GraphNode, NodeId } from "../../model/types";
import { getStart, nodeById, visibleOutgoing } from "../../model/doc";
import { escapeSelector } from "../dom";
import { plainText } from "../text";
import {
  emit,
  getRule,
  hasWalk,
  nodeElement,
  shortestPath,
  type DiagramCore,
  type NodeElement,
  type ViewSnapshot,
} from "./core";
import { applyViewport, centerOn, reveal } from "./viewport";
import { setSettings } from "./settings/update";
import { renderState, syncView } from "./present";
import { walkStep } from "./walk";

export function select(core: DiagramCore, id: NodeId | null): void {
  if (!id) {
    core.state.selected = null;
    core.state.path = [];
    core.detailPinned = false;
    core.detail.close();
    renderState(core);
    emit(core, "select", { node: null });
    return;
  }
  const node = nodeById(core.doc, id);
  if (!node) return;
  core.state.selected = id;
  core.state.path = shortestPath(core.doc, getStart(core.doc)?.id, id);
  core.detailPinned = core.state.mode !== "edit";
  if (core.state.mode !== "edit") openDetail(core, node, true);
  if (core.state.mode === "read") {
    const text = plainText(node.text) || node.id;
    const note = node.note?.trim() ? plainText(node.note) : "";
    core.voice.speak(note ? `${text}. ${note}` : text);
  }
  renderState(core);
  if (core.state.view === "tree") {
    const target = nodeElement(core, id);
    if (core.state.mode === "edit") reveal(core, id);
    // In the editor, moving focus here would steal it from the panel's fields.
    if (target && core.state.mode !== "edit") target.focus({ preventScroll: true });
  } else {
    const row = core.outline?.querySelector<HTMLElement>(
      `[data-node-id="${escapeSelector(id)}"]`,
    );
    if (row) row.focus();
  }
  emit(core, "select", { node });
}

export function getSelection(core: DiagramCore): NodeId | null {
  return core.state.selected;
}

/**
 * Open a step from a shared link. When the short view hides it, expand the
 * full tree first, then select and centre it.
 */
export function openStep(core: DiagramCore, id: NodeId): void {
  if (!nodeById(core.fullDoc, id)) return;
  if (!nodeById(core.doc, id) && core.settings.detail !== "full") {
    setSettings(core, { detail: "full" });
  }
  select(core, id);
  centerOn(core, id);
}

/** Capture the reader's place before a same-tree text swap, such as a locale change. */
export function captureView(core: DiagramCore): ViewSnapshot | null {
  if (!core.svg) return null;
  return {
    selected: core.state.selected,
    path: [...core.state.path],
    zoom: core.state.zoom,
    pan: { ...core.state.pan },
    userZoomed: core.state.userZoomed,
    view: core.state.view,
    detail: core.detail.isOpen ? core.detail.nodeId : null,
    detailPinned: core.detailPinned,
  };
}

/** Put the reader back on the same step and zoom after the new text lands. */
export function restoreView(core: DiagramCore, snapshot: ViewSnapshot): void {
  const selected =
    snapshot.selected && nodeById(core.doc, snapshot.selected) ? snapshot.selected : null;
  core.state.selected = selected;
  core.state.path = snapshot.path.filter((id) => !!nodeById(core.doc, id));
  core.state.zoom = snapshot.zoom;
  core.state.pan = { ...snapshot.pan };
  core.state.userZoomed = snapshot.userZoomed;
  core.state.view = snapshot.view;
  syncView(core);
  applyViewport(core);
  renderState(core);
  if (snapshot.detail) {
    const node = nodeById(core.doc, snapshot.detail);
    if (node) openDetail(core, node, snapshot.detailPinned);
  }
}

export function openDetail(core: DiagramCore, node: GraphNode, pinned: boolean): void {
  core.detailPinned = pinned;
  core.detail.element.classList.toggle("is-preview", !pinned);
  core.detail.setMessages(core.messages);
  core.detail.open(
    node,
    core.doc,
    getRule(core, node.id),
    hasWalk(core),
    pinned ? core.state.path : [],
  );
  core.stage.classList.toggle("has-detail", pinned);
  placeDetail(core, node.id);
}

/**
 * Keep the card out of the way: on the far side from its step, and inside the
 * part of the tree that is on screen.
 */
function placeDetail(core: DiagramCore, id: NodeId): void {
  const step = nodeElement(core, id);
  const card = core.detail.element;
  if (!step) return;
  const stage = core.stage.getBoundingClientRect();
  const box = step.getBoundingClientRect();
  const onRight = box.left + box.width / 2 > stage.left + stage.width / 2;
  card.dataset.side = onRight ? "left" : "right";
  const lowest = Math.max(0, stage.height - card.offsetHeight);
  const visibleTop = Math.max(0, 8 - stage.top);
  card.style.setProperty("--pq-detail-top", `${Math.round(Math.min(visibleTop, lowest))}px`);
}

export function closeDetail(core: DiagramCore, returnFocus: boolean): void {
  const id = core.detail.nodeId ?? core.state.selected;
  const wasPinned = core.detailPinned;
  core.detailPinned = false;
  if (wasPinned) core.hoverSuppressedUntil = Date.now() + 400;
  core.detail.close();
  core.stage.classList.remove("has-detail");
  if (returnFocus && id) {
    const target = nodeElement(core, id);
    if (target) target.focus({ preventScroll: true });
  }
}

export function setHover(core: DiagramCore, handle: NodeId | null): void {
  let id = handle;
  // Closing a pinned card under the pointer causes a layout shift and a new
  // pointerover. Do not turn that into an immediate preview.
  if (id && Date.now() < core.hoverSuppressedUntil) id = null;
  core.hoverId = id;
  for (const element of core.svg?.querySelectorAll<NodeElement>(".pq-node") ?? []) {
    element.classList.toggle("is-hover", element.dataset.nodeId === id);
  }
  if (!id) {
    if (!core.detailPinned) closeDetail(core, false);
    return;
  }
  const node = nodeById(core.doc, id);
  if (node && !core.detailPinned) openDetail(core, node, false);
}

export function activateNode(core: DiagramCore, id: NodeId): void {
  if (core.state.mode === "walk") {
    const current = core.state.walk?.current;
    if (!current) return;
    if (current === id) {
      // Enter on the current node advances when there is no choice to make.
      const choices = visibleOutgoing(core.doc, current);
      if (choices.length === 1) walkStep(core, choices[0].id);
      return;
    }
    const edge = visibleOutgoing(core.doc, current).find((candidate) => candidate.to === id);
    // A walk only moves through an outgoing choice. Never replace its path.
    if (edge) walkStep(core, edge.id);
    return;
  }
  select(core, id);
  const node = nodeById(core.doc, id);
  if (node) {
    emit(core, "nodeclick", { node });
    core.options.onNodeClick?.(node);
  }
}

/** The rendered SVG group for one node. The editor draws over it. */
export function getNodeElement(core: DiagramCore, id: NodeId): SVGGElement | null {
  return nodeElement(core, id);
}

export function focusNode(
  core: DiagramCore,
  id: NodeId,
  options: { focus?: boolean; smooth?: boolean } = {},
): void {
  const target = nodeElement(core, id);
  if (!target) return;
  if (options.focus !== false) target.focus({ preventScroll: true });
  centerOn(core, id, !!options.smooth);
}
