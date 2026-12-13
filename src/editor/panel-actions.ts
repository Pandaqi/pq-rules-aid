import type { Diagram } from "../entries/core";
import type { Format, GraphDoc, NodeId } from "../model/types";
import type { EdgePatch, NodePatch } from "../model/ops";
import { moveNode, removeEdge, resizeNode, setStart } from "../model/ops";
import type { EditorPanelActions, EditorPanelState } from "./panel/types";
import { copyText, downloadText, shareText } from "./files";
import type { EditorOptions } from "./types";
import type { EditorStore } from "./store";

/** Everything the panel asks the editor to do. */
export interface PanelBindingHost {
  document: Document;
  tree: Diagram;
  store: EditorStore;
  options: EditorOptions;
  fileInput: HTMLInputElement;
  t(key: string, params?: Record<string, string | number>): string;
  getMessage(): string | null;
  getSavedAt(): string | null;
  getDraftText(): string | null;
  getConnectFrom(): NodeId | null;
  disable(): void;
  undo(): void;
  redo(): void;
  addChild(id: NodeId): void;
  connect(id: NodeId | null): void;
  askRemove(id: NodeId): void;
  commit(next: GraphDoc, select?: NodeId | null): void;
  setFormat(format: Format): void;
  patchNode(id: NodeId, patch: NodePatch): void;
  patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): void;
  retarget(from: NodeId, to: NodeId, target: NodeId): void;
  addLink(from: NodeId, to: NodeId): void;
  resetLayout(): void;
  select(id: NodeId | null): void;
  setMessage(message: string): void;
  restoreDraft(): void;
  discardDraft(): void;
  addFirstStep(): void;
}

export function createPanelState(host: PanelBindingHost): EditorPanelState {
  const store = host.store;
  return {
    doc: store.doc,
    selected: store.selected,
    edge: store.selectedEdge,
    connectFrom: host.getConnectFrom(),
    format: store.format,
    canUndo: store.canUndo,
    canRedo: store.canRedo,
    canResetLayout: store.canResetLayout,
    savedAt: host.getSavedAt(),
    src: !!host.options.src,
    shared: !!host.options.src === false && host.tree.element.hasAttribute("data-shared"),
    diagnostics: store.diagnostics,
    draft: host.getDraftText(),
    message: host.getMessage(),
  };
}

export function createPanelActions(host: PanelBindingHost): EditorPanelActions {
  const store = host.store;
  return {
    close: () => host.disable(),
    undo: () => host.undo(),
    redo: () => host.redo(),
    addChild: (id) => host.addChild(id),
    connect: (id) => host.connect(id),
    removeNode: (id) => host.askRemove(id),
    setStart: (id) => host.commit(setStart(store.doc, id), id),
    setFormat: (format) => host.setFormat(format),
    patchNode: (id, patch) => host.patchNode(id, patch),
    patchEdge: (from, to, patch) => host.patchEdge(from, to, patch),
    retarget: (from, to, target) => host.retarget(from, to, target),
    removeEdge: (from, to) => {
      store.selectedEdge = null;
      host.commit(removeEdge(store.doc, from, to), store.selected);
    },
    addLink: (from, to) => host.addLink(from, to),
    resetNode: (id) => {
      let next = moveNode(store.doc, id, null);
      next = resizeNode(next, id, null);
      host.commit(next, id);
    },
    resetLayout: () => host.resetLayout(),
    select: (id) => host.select(id),
    download: () => {
      const title = store.doc.meta.title ?? host.t("editor.untitled");
      downloadText(store.text, store.format, title);
      host.setMessage(host.t("editor.downloaded"));
    },
    copy: () => {
      void copyText(host.document, store.text).then((copied) =>
        host.setMessage(host.t(copied ? "editor.copied" : "editor.copyFailed")),
      );
    },
    share: () => {
      void shareText(host.document, store.text).then((outcome) =>
        host.setMessage(
          host.t(
            outcome === "too-large"
              ? "editor.shareTooLarge"
              : outcome === "shared"
                ? "editor.shared"
                : "editor.shareReady",
          ),
        ),
      );
    },
    loadFile: () => host.fileInput.click(),
    print: () => host.tree.print(),
    svg: () => host.tree.downloadSVG(),
    png: () => void host.tree.downloadPNG(),
    restoreDraft: () => host.restoreDraft(),
    discardDraft: () => host.discardDraft(),
    addFirstStep: () => host.addFirstStep(),
  };
}
