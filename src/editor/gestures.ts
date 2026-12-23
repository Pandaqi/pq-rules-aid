import type { Diagram } from "../entries/core";
import type { GraphDoc, NodeId } from "../model/types";
import type { NodePatch } from "../model/ops";
import { addEdge, addNode, moveNode, removeEdge, resizeNode } from "../model/ops";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface GestureDeps {
  document: Document;
  tree: Diagram;
  isEnabled(): boolean;
  isConnecting(): boolean;
  getDoc(): GraphDoc;
  commit(next: GraphDoc, select?: NodeId | null): void;
  select(id: NodeId | null): void;
  patchNode(id: NodeId, patch: NodePatch): void;
  addLink(from: NodeId, to: NodeId): void;
  setMessage(message: string): void;
  clearEdgeSelection(): void;
  t(key: string, params?: Record<string, string | number>): string;
}

/**
 * Pointer editing over one tree: drag, resize, link pull, edge pull and the
 * inline text field. It keeps only the gesture that is in progress.
 */
export class EditorGestures {
  private drag?: {
    id: NodeId;
    pointerId: number;
    startX: number;
    startY: number;
    boardX: number;
    boardY: number;
    moved: boolean;
  };
  private resize?: {
    id: NodeId;
    pointerId: number;
    startX: number;
    startY: number;
    width: number;
    height: number;
    preview: HTMLDivElement;
  };
  private linking?: { from: NodeId; pointerId: number; line: SVGPathElement };
  private edgePull?: {
    from: NodeId;
    to: NodeId;
    pointerId: number;
    startX: number;
    startY: number;
    group: SVGGElement;
    moved: boolean;
  };
  private inline?: { id: NodeId; field: HTMLTextAreaElement };

  constructor(private readonly deps: GestureDeps) {}

  get hasLink(): boolean {
    return !!this.linking;
  }

  get hasInline(): boolean {
    return !!this.inline;
  }

  onPointerDown(event: PointerEvent): void {
    if (!this.deps.isEnabled() || event.button !== 0) return;
    const target = event.target as Element | null;
    // A panel control can be replaced by its own change handler; a detached
    // target must not become a background click on the canvas.
    if (!target || !target.isConnected) return;
    if (target.closest(".pq-editor, .pq-toolbar, .pq-settings, .pq-detail, .pq-walk")) {
      return;
    }
    const edge = target.closest<SVGGElement>(".pq-edge");
    if (edge?.dataset.edgeFrom && edge.dataset.edgeTo) {
      // Pull a line away to sever it. A click without movement still selects.
      this.edgePull = {
        from: edge.dataset.edgeFrom,
        to: edge.dataset.edgeTo,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        group: edge,
        moved: false,
      };
      // No pointer capture here: it would retarget the following click and
      // double-click, so line selection and line split would stop working.
      return;
    }
    const node = target.closest<SVGGElement>(".pq-node");
    const id = node?.dataset.nodeId;
    if (!id) return;
    if (target.closest(".pq-link-handle") || event.altKey) {
      // The round handle on hover, or Alt+drag anywhere on the node, starts a
      // link. Drag onto another node, back onto this node for a self loop, or
      // onto empty canvas to create a connected step.
      this.startLink(id, event);
      return;
    }
    if (target.closest(".pq-resize-handle")) {
      this.startResize(id, event);
      return;
    }
    if (this.deps.isConnecting()) return;
    const box = this.deps.tree.layoutResult?.boxes.get(id);
    if (!box) return;
    event.preventDefault();
    event.stopPropagation();
    this.drag = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      boardX: box.x,
      boardY: box.y,
      moved: false,
    };
    try {
      node.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an optimization; the window listeners still work.
    }
    node.classList.add("is-dragging");
  }

  onPointerMove(event: PointerEvent): void {
    if (this.edgePull && this.edgePull.pointerId === event.pointerId) {
      if (
        Math.hypot(event.clientX - this.edgePull.startX, event.clientY - this.edgePull.startY) > 16
      ) {
        this.edgePull.moved = true;
        this.edgePull.group.classList.add("is-pulling");
      }
      return;
    }
    if (this.linking && this.linking.pointerId === event.pointerId) {
      const point = this.boardPoint(event.clientX, event.clientY);
      const box = this.deps.tree.layoutResult?.boxes.get(this.linking.from);
      if (point && box) {
        this.linking.line.setAttribute(
          "d",
          `M ${box.x + box.w} ${box.y} L ${point.x} ${point.y}`,
        );
      }
      return;
    }
    if (this.drag && this.drag.pointerId === event.pointerId) {
      const dx = (event.clientX - this.drag.startX) / Math.max(0.2, this.deps.tree.zoom);
      const dy = (event.clientY - this.drag.startY) / Math.max(0.2, this.deps.tree.zoom);
      if (Math.abs(dx) + Math.abs(dy) > 2) this.drag.moved = true;
      const x = Math.round((this.drag.boardX + dx) / 8) * 8;
      const y = Math.round((this.drag.boardY + dy) / 8) * 8;
      const node = this.nodeGroup(this.drag.id);
      if (node) node.setAttribute("transform", `translate(${x} ${y})`);
      return;
    }
    if (this.resize && this.resize.pointerId === event.pointerId) {
      const zoom = Math.max(0.2, this.deps.tree.zoom);
      const width = Math.max(
        40,
        Math.round((this.resize.width + (event.clientX - this.resize.startX) / zoom) / 4) * 4,
      );
      const height = Math.max(
        40,
        Math.round((this.resize.height + (event.clientY - this.resize.startY) / zoom) / 4) * 4,
      );
      this.resize.preview.style.width = `${width * zoom}px`;
      this.resize.preview.style.height = `${height * zoom}px`;
    }
  }

  onPointerUp(event: PointerEvent): void {
    if (this.edgePull && this.edgePull.pointerId === event.pointerId) {
      const pull = this.edgePull;
      this.edgePull = undefined;
      pull.group.classList.remove("is-pulling");
      if (pull.moved) {
        event.preventDefault();
        this.deps.clearEdgeSelection();
        this.deps.commit(removeEdge(this.deps.getDoc(), pull.from, pull.to), null);
        this.deps.setMessage(this.deps.t("editor.deletedEdge"));
      }
      return;
    }
    if (this.linking && this.linking.pointerId === event.pointerId) {
      this.endLink(event);
      return;
    }
    if (this.drag && this.drag.pointerId === event.pointerId) {
      const { id, moved } = this.drag;
      const node = this.nodeGroup(id);
      this.endDrag();
      if (moved) {
        const box = this.deps.tree.layoutResult?.boxes.get(id);
        const nodeBox = node?.getAttribute("transform")?.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
        if (box && nodeBox) {
          const x = Number(nodeBox[1]) + box.w / 2;
          const y = Number(nodeBox[2]) + box.h / 2;
          this.deps.commit(moveNode(this.deps.getDoc(), id, { x, y }), id);
          this.deps.setMessage(this.deps.t("editor.pinned"));
        }
      }
      return;
    }
    if (this.resize && this.resize.pointerId === event.pointerId) {
      const zoom = Math.max(0.2, this.deps.tree.zoom);
      const width = Math.max(
        40,
        Math.round((this.resize.width + (event.clientX - this.resize.startX) / zoom) / 4) * 4,
      );
      const height = Math.max(
        40,
        Math.round((this.resize.height + (event.clientY - this.resize.startY) / zoom) / 4) * 4,
      );
      const { id } = this.resize;
      this.endResize();
      this.deps.commit(resizeNode(this.deps.getDoc(), id, { w: width, h: height }), id);
    }
  }

  /** Double-click a node to edit it, a line to split it, or the canvas to add. */
  onDoubleClick(event: MouseEvent): void {
    if (!this.deps.isEnabled()) return;
    const target = event.target as Element | null;
    if (!target || target.closest(".pq-resize-handle")) return;
    const node = target.closest<SVGGElement>(".pq-node");
    const id = node?.dataset.nodeId;
    if (id) {
      event.preventDefault();
      event.stopPropagation();
      this.deps.select(id);
      this.startInline(id);
      return;
    }
    const edge = target.closest<SVGGElement>(".pq-edge");
    if (edge?.dataset.edgeFrom && edge.dataset.edgeTo) {
      event.preventDefault();
      event.stopPropagation();
      this.insertOnEdge(edge.dataset.edgeFrom, edge.dataset.edgeTo, event);
      return;
    }
    if (
      !target.closest(".pq-canvas") ||
      target.closest(".pq-edge, .pq-editor, .pq-toolbar, .pq-settings, .pq-detail, .pq-walk")
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.addNodeAt(event);
  }

  private startResize(id: NodeId, event: PointerEvent): void {
    const box = this.deps.tree.layoutResult?.boxes.get(id);
    const group = this.nodeGroup(id);
    if (!box || !group) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = group.getBoundingClientRect();
    const host = this.deps.tree.element.getBoundingClientRect();
    const preview = this.deps.document.createElement("div");
    preview.className = "pq-editor-resize-preview";
    preview.style.insetInlineStart = `${rect.left - host.left}px`;
    preview.style.insetBlockStart = `${rect.top - host.top}px`;
    preview.style.width = `${rect.width}px`;
    preview.style.height = `${rect.height}px`;
    this.deps.tree.element.append(preview);
    try {
      (event.target as Element | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // The window listeners still finish the resize without capture.
    }
    this.resize = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width: box.w,
      height: box.h,
      preview,
    };
  }

  endResize(): void {
    this.resize?.preview.remove();
    this.resize = undefined;
  }

  private startLink(id: NodeId, event: PointerEvent): void {
    const svg = this.deps.tree.svg;
    const box = this.deps.tree.layoutResult?.boxes.get(id);
    if (!svg || !box) return;
    event.preventDefault();
    event.stopPropagation();
    const line = this.deps.document.createElementNS(SVG_NS, "path");
    line.setAttribute("class", "pq-editor-link-line");
    line.setAttribute("d", `M ${box.x + box.w} ${box.y} L ${box.x + box.w} ${box.y}`);
    svg.append(line);
    try {
      (event.target as Element | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // The element listeners still finish the link without capture.
    }
    this.linking = { from: id, pointerId: event.pointerId, line };
    this.deps.tree.element.classList.add("pq-linking");
  }

  private endLink(event: PointerEvent): void {
    const linking = this.linking;
    if (!linking) return;
    this.cancelLink();
    const target = this.deps.document.elementFromPoint(event.clientX, event.clientY);
    const node = target?.closest<SVGGElement>(".pq-node");
    const id = node?.dataset.nodeId;
    if (id) {
      this.deps.addLink(linking.from, id);
      return;
    }
    // Released on empty canvas: add a step at that point and connect it.
    if (!target?.closest(".pq-canvas")) return;
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(this.deps.getDoc(), { text: this.deps.t("editor.newStep") });
    let next = moveNode(result.doc, result.id, {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    });
    next = addEdge(next, linking.from, result.id).doc;
    this.deps.commit(next, result.id);
    this.deps.document.defaultView?.requestAnimationFrame(() => this.startInline(result.id));
  }

  cancelLink(): void {
    this.linking?.line.remove();
    this.linking = undefined;
    this.deps.tree.element.classList.remove("pq-linking");
  }

  /** Map a screen point to the board, using any drawn node as the anchor. */
  private boardPoint(clientX: number, clientY: number): { x: number; y: number } | null {
    const result = this.deps.tree.layoutResult;
    const anchor = result ? [...result.boxes.entries()][0] : undefined;
    if (!anchor) return null;
    const group = this.nodeGroup(anchor[0]);
    const shape = group?.querySelector<SVGGraphicsElement>(".pq-node-shape") ?? group;
    const rect = shape?.getBoundingClientRect();
    if (!rect) return null;
    const zoom = Math.max(0.2, this.deps.tree.zoom);
    return {
      x: anchor[1].x + (clientX - rect.left) / zoom,
      y: anchor[1].y + (clientY - rect.top) / zoom,
    };
  }

  private addNodeAt(event: MouseEvent): void {
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(this.deps.getDoc(), { text: this.deps.t("editor.newStep") });
    const center = {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    };
    const id = result.id;
    this.deps.commit(moveNode(result.doc, id, center), id);
    this.deps.document.defaultView?.requestAnimationFrame(() => this.startInline(id));
  }

  /** Double-click a line: put a new step in the middle of that link. */
  private insertOnEdge(from: NodeId, to: NodeId, event: MouseEvent): void {
    const doc = this.deps.getDoc();
    const edge = doc.edges.find((candidate) => candidate.from === from && candidate.to === to);
    if (!edge) return;
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(doc, { text: this.deps.t("editor.newStep") });
    let next = moveNode(result.doc, result.id, {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    });
    next = removeEdge(next, from, to);
    next = addEdge(next, from, result.id, edge.label).doc;
    next = addEdge(next, result.id, to).doc;
    this.deps.commit(next, result.id);
    this.deps.setMessage(this.deps.t("editor.splitEdge"));
    this.deps.document.defaultView?.requestAnimationFrame(() => this.startInline(result.id));
  }

  endDrag(): void {
    if (this.drag) this.nodeGroup(this.drag.id)?.classList.remove("is-dragging");
    this.drag = undefined;
  }

  startInline(id: NodeId): void {
    if (!this.deps.isEnabled()) return;
    this.cancelInline();
    const doc = this.deps.getDoc();
    const node = doc.nodes.find((candidate) => candidate.id === id);
    const group = this.nodeGroup(id);
    if (!node || !group) return;
    const shape = group.querySelector<SVGGraphicsElement>(".pq-node-shape") ?? group;
    const rect = shape.getBoundingClientRect();
    const host = this.deps.tree.element.getBoundingClientRect();
    const zoom = Math.max(0.2, this.deps.tree.zoom);
    const computed = this.deps.document.defaultView?.getComputedStyle(this.deps.tree.element);
    const fontSize =
      Number.parseFloat(computed?.getPropertyValue("--pq-tree-font-size") ?? "15") || 15;
    const field = this.deps.document.createElement("textarea");
    field.className = "pq-editor-inline";
    field.value = node.text;
    field.rows = 2;
    field.style.insetInlineStart = `${rect.left - host.left}px`;
    // A new step can sit below the visible tree; keep its text box reachable.
    const lowest = host.height - Math.max(32, rect.height) - 8;
    field.style.insetBlockStart = `${Math.max(0, Math.min(rect.top - host.top, lowest))}px`;
    // Room to type, even when the tree is zoomed out.
    field.style.width = `${Math.max(180, rect.width)}px`;
    field.style.height = `${Math.max(64, rect.height)}px`;
    field.style.fontSize = `${Math.max(14, fontSize * zoom)}px`;
    field.style.lineHeight = String(computed?.lineHeight ?? 1.35);
    field.setAttribute("aria-label", this.deps.t("editor.text"));
    this.deps.tree.element.append(field);
    this.inline = { id, field };
    let done = false;
    const finish = (commit: boolean): void => {
      if (done) return;
      done = true;
      const value = field.value.trim();
      field.remove();
      this.inline = undefined;
      if (commit && value && value !== node.text) {
        const patch: NodePatch = { text: value };
        if (node.kind === (node.text.trim().endsWith("?") ? "decision" : "action")) {
          patch.kind = value.endsWith("?") ? "decision" : "action";
        }
        this.deps.patchNode(id, patch);
      }
    };
    field.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        finish(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    });
    field.addEventListener("blur", () => finish(true));
    // Scrolling the clipped tree box to the field would shove the whole editor.
    field.focus({ preventScroll: true });
    field.select();
  }

  cancelInline(): void {
    if (!this.inline) return;
    const field = this.inline.field;
    this.inline = undefined;
    field.remove();
  }

  private nodeGroup(id: NodeId): SVGGElement | null {
    return this.deps.tree.getNodeElement(id);
  }
}
