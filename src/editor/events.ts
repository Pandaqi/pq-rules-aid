import type { Diagram } from "../entries/core";
import type { GraphDoc, NodeId } from "../model/types";
import { removeEdge, removeNode } from "../model/ops";
import { nodeById } from "../model/doc";
import { isTextField } from "../interact/dom";
import type { EditorGestures } from "./gestures";

export interface EditorEventDeps {
  document: Document;
  element: HTMLElement;
  tree: Diagram;
  signal: AbortSignal;
  gestures: EditorGestures;
  isEnabled(): boolean;
  getConnecting(): NodeId | null;
  getDoc(): GraphDoc;
  getSelected(): NodeId | null;
  getSelectedEdge(): { from: NodeId; to: NodeId } | null;
  setSelected(id: NodeId | null): void;
  setSelectedEdge(edge: { from: NodeId; to: NodeId } | null): void;
  select(id: NodeId | null): void;
  connect(from: NodeId | null): void;
  addLink(from: NodeId, to: NodeId): void;
  undo(): void;
  redo(): void;
  commit(next: GraphDoc, select?: NodeId | null): void;
  setMessage(message: string): void;
  updatePanel(): void;
  decorateSelection(): void;
  readFile(file: File): void;
  t(key: string, params?: Record<string, string | number>): string;
}

/** DOM listeners for one editor. The editor owns the panel and the tree events. */
export function bindEditorEvents(deps: EditorEventDeps): void {
  const { element, signal } = deps;
  element.addEventListener("pointerdown", (event) => deps.gestures.onPointerDown(event), {
    capture: true,
    signal,
  });
  element.addEventListener("pointermove", (event) => deps.gestures.onPointerMove(event), {
    signal,
  });
  element.addEventListener("pointerup", (event) => deps.gestures.onPointerUp(event), { signal });
  element.addEventListener("pointercancel", (event) => deps.gestures.onPointerUp(event), {
    signal,
  });
  element.addEventListener("dblclick", (event) => deps.gestures.onDoubleClick(event), {
    capture: true,
    signal,
  });
  element.addEventListener("click", (event) => onClick(deps, event), { signal });
  element.addEventListener("keydown", (event) => onKeyDown(deps, event), { signal });
  // Undo must work when focus sits on the panel or the page body.
  deps.document.addEventListener("keydown", (event) => onKeyDown(deps, event), { signal });
  element.addEventListener(
    "dragover",
    (event) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    },
    { signal },
  );
  element.addEventListener(
    "drop",
    (event) => {
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      event.preventDefault();
      deps.readFile(file);
    },
    { signal },
  );
}

function onClick(deps: EditorEventDeps, event: MouseEvent): void {
  if (!deps.isEnabled()) return;
  const target = event.target as Element | null;
  if (!target || !target.isConnected) return;
  if (target.closest(".pq-editor, .pq-toolbar, .pq-settings, .pq-detail, .pq-walk")) return;
  const edgeGroup = target.closest<SVGGElement>(".pq-edge");
  if (edgeGroup?.dataset.edgeFrom && edgeGroup.dataset.edgeTo) {
    deps.setSelectedEdge({
      from: edgeGroup.dataset.edgeFrom,
      to: edgeGroup.dataset.edgeTo,
    });
    deps.setSelected(null);
    deps.updatePanel();
    deps.decorateSelection();
    return;
  }
  const node = target.closest<SVGGElement>(".pq-node");
  const id = node?.dataset.nodeId;
  if (!id) {
    deps.select(null);
    return;
  }
  const from = deps.getConnecting();
  if (from) {
    deps.connect(null);
    deps.addLink(from, id);
    return;
  }
  deps.setSelected(id);
  deps.setSelectedEdge(null);
  deps.decorateSelection();
  deps.updatePanel();
}

function onKeyDown(deps: EditorEventDeps, event: KeyboardEvent): void {
  if (!deps.isEnabled() || event.defaultPrevented) return;
  if (isTextField(event.target)) return;
  const mod = event.ctrlKey || event.metaKey;
  if (mod && (event.key === "z" || event.key === "Z")) {
    event.preventDefault();
    if (event.shiftKey) deps.redo();
    else deps.undo();
    return;
  }
  if (mod && (event.key === "y" || event.key === "Y")) {
    event.preventDefault();
    deps.redo();
    return;
  }
  if (event.key === "Escape") {
    if (deps.gestures.hasLink) {
      deps.gestures.cancelLink();
      event.preventDefault();
      return;
    }
    if (deps.gestures.hasInline) {
      deps.gestures.cancelInline();
      event.preventDefault();
      return;
    }
    if (deps.getConnecting()) {
      deps.connect(null);
      event.preventDefault();
      return;
    }
    if (deps.getSelected() || deps.getSelectedEdge()) {
      deps.setSelected(null);
      deps.setSelectedEdge(null);
      deps.tree.select(null);
      deps.decorateSelection();
      deps.updatePanel();
      event.preventDefault();
    }
    return;
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    const edge = deps.getSelectedEdge();
    if (edge) {
      event.preventDefault();
      deps.setSelectedEdge(null);
      deps.commit(removeEdge(deps.getDoc(), edge.from, edge.to), null);
      return;
    }
    const selected = deps.getSelected();
    if (selected) {
      event.preventDefault();
      const text = nodeById(deps.getDoc(), selected)?.text ?? "";
      deps.commit(removeNode(deps.getDoc(), selected), null);
      deps.setMessage(deps.t("editor.deletedNode", { text: text.slice(0, 40) }));
    }
  }
}
