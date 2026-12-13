import type { Diagram } from "../entries/core";
import type { GraphDoc, NodeId } from "../model/types";
import type { NodeBox } from "../layout";
import { resizeNode } from "../model/ops";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface DecorationDeps {
  document: Document;
  tree: Diagram;
  isEnabled(): boolean;
  getDoc(): GraphDoc;
  getSelected(): NodeId | null;
  getSelectedEdge(): { from: NodeId; to: NodeId } | null;
  commit(next: GraphDoc, select?: NodeId | null): void;
}

/**
 * Draws the edit handles over the current SVG. The core renderer stays pure;
 * this class adds and removes handles after every render.
 */
export class EditorDecorations {
  constructor(private readonly deps: DecorationDeps) {}

  decorate(): void {
    const svg = this.deps.tree.svg;
    if (!this.deps.isEnabled() || !svg) return;
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-node")) {
      const id = group.dataset.nodeId;
      const box = id ? this.deps.tree.layoutResult?.boxes.get(id) : undefined;
      if (!id || !box) continue;
      this.addLinkHandle(group, box);
      if (id === this.deps.getSelected()) this.addResizeHandle(group, box, id);
    }
    // A broken image must not leave an empty hole: draw a placeholder frame.
    for (const image of svg.querySelectorAll<SVGImageElement>("image.pq-node-media")) {
      if (image.dataset.errorBound) continue;
      image.dataset.errorBound = "1";
      image.addEventListener(
        "error",
        () => {
          image.classList.add("is-broken");
          const fallback = this.deps.document.createElementNS(SVG_NS, "rect");
          fallback.setAttribute("class", "pq-node-media-fallback");
          for (const name of ["x", "y", "width", "height"]) {
            fallback.setAttribute(name, image.getAttribute(name) ?? "0");
          }
          fallback.setAttribute("rx", "4");
          image.after(fallback);
        },
        { once: true },
      );
    }
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-edge")) {
      if (group.querySelector(".pq-edge-hit")) continue;
      const path = group.querySelector(".pq-edge-path");
      if (!path) continue;
      const hit = path.cloneNode(false) as SVGPathElement;
      hit.setAttribute("class", "pq-edge-hit");
      hit.removeAttribute("stroke-dasharray");
      hit.removeAttribute("marker-end");
      group.append(hit);
    }
    this.decorateSelection();
  }

  strip(): void {
    const svg = this.deps.tree.svg;
    if (!svg) return;
    for (const handle of svg.querySelectorAll(
      ".pq-resize-handle, .pq-link-handle, .pq-edge-hit, .pq-editor-link-line",
    )) {
      handle.remove();
    }
    for (const group of svg.querySelectorAll(".pq-node, .pq-edge")) {
      group.classList.remove("is-edit-selected", "is-connect-target");
    }
  }

  decorateSelection(): void {
    const svg = this.deps.tree.svg;
    if (!svg) return;
    const selected = this.deps.getSelected();
    const selectedEdge = this.deps.getSelectedEdge();
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-node")) {
      const isSelected = group.dataset.nodeId === selected;
      group.classList.toggle("is-edit-selected", isSelected);
      if (!isSelected) {
        group.querySelector(".pq-resize-handle")?.remove();
      } else {
        const id = group.dataset.nodeId;
        const box = id ? this.deps.tree.layoutResult?.boxes.get(id) : undefined;
        if (id && box) {
          this.addLinkHandle(group, box);
          this.addResizeHandle(group, box, id);
        }
      }
    }
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-edge")) {
      group.classList.toggle(
        "is-edit-selected",
        !!selectedEdge &&
          group.dataset.edgeFrom === selectedEdge.from &&
          group.dataset.edgeTo === selectedEdge.to,
      );
    }
  }

  /** Every node can start a link; the handle shows on hover and on selection. */
  private addLinkHandle(group: SVGGElement, box: NodeBox): void {
    if (group.querySelector(".pq-link-handle")) return;
    const link = this.deps.document.createElementNS(SVG_NS, "circle");
    link.setAttribute("class", "pq-link-handle");
    link.setAttribute("cx", String(box.w));
    link.setAttribute("cy", "0");
    link.setAttribute("r", "7");
    group.append(link);
  }

  /** The resize grip belongs to the selected node only. */
  private addResizeHandle(group: SVGGElement, box: NodeBox, id: NodeId): void {
    if (group.querySelector(".pq-resize-handle")) return;
    const handle = this.deps.document.createElementNS(SVG_NS, "rect");
    handle.setAttribute("class", "pq-resize-handle");
    handle.setAttribute("x", String(box.w - 9));
    handle.setAttribute("y", String(box.h - 9));
    handle.setAttribute("width", "16");
    handle.setAttribute("height", "16");
    handle.setAttribute("rx", "3");
    handle.addEventListener("dblclick", (event) => {
      event.stopPropagation();
      this.deps.commit(resizeNode(this.deps.getDoc(), id, null), id);
    });
    group.append(handle);
  }
}
