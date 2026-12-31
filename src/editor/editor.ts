/** Inline editing, gestures, undo, drafts and files over one Diagram. */
import type { Diagram, ToolbarButtonHandle } from "../entries/core";
import type { Format, GraphDoc, NodeId } from "../model/types";
import type { EdgePatch, NodePatch } from "../model/ops";
import { removeNode, updateEdge } from "../model/ops";
import { childrenOf, getStart, nodeById } from "../model/doc";
import { stringify } from "../parser";
import { hashText } from "../core/share";
import { translate } from "../i18n/translate";
import { EditorPanel, type EditorPanelState } from "./panel";
import { EditorDecorations } from "./decorations";
import { EditorGestures } from "./gestures";
import { bindEditorEvents } from "./events";
import { EditorStore, type DocumentChange } from "./store";
import { createPanelActions, createPanelState, type PanelBindingHost } from "./panel-actions";
import { readFileText } from "./files";
import { formatOf, readDraft, storageOf, timeLabel, type Draft } from "./draft";
import type { EditorHandle, EditorOptions } from "./types";

export type { EditorHandle, EditorOptions, EditorState } from "./types";

const STORAGE_PREFIX = "pq-rules-aid:";

/** The editor over one Diagram. The core never imports this class. */
export class Editor implements EditorHandle {
  readonly tree: Diagram;
  private readonly options: EditorOptions;
  private readonly document: Document;
  private readonly store: EditorStore;
  private readonly panel: EditorPanel;
  private readonly status: HTMLParagraphElement;
  private readonly fileInput: HTMLInputElement;
  private readonly abort = new AbortController();
  private readonly storageKey: string;
  private readonly panelBinding: PanelBindingHost;
  private readonly gestures: EditorGestures;
  private readonly decorations: EditorDecorations;

  private connectFrom: NodeId | null = null;
  private enabled = false;
  private destroyed = false;
  private editButton?: ToolbarButtonHandle;
  private draftText: string | null = null;
  private message: string | null = null;
  private savedAt: string | null = null;
  private saveTimer?: number;
  private pendingDelete: NodeId | null = null;
  private deleteTimer?: number;
  private readonly storage: boolean;

  constructor(tree: Diagram, options: EditorOptions = {}) {
    this.tree = tree;
    this.options = options;
    this.document = tree.element.ownerDocument;
    // The full tree, not the short view that may be on screen.
    const doc = tree.getDoc();
    const text = options.text ?? stringify(doc, { format: doc.format });
    this.store = new EditorStore(
      text,
      doc,
      tree.diagnostics,
      formatOf(text, options.format, options.filename),
      options.filename,
    );
    this.storageKey = `${STORAGE_PREFIX}${options.docKey ?? options.src ?? `draft-${hashText(text)}`}`;
    this.storage = options.storage !== false;
    this.status = this.document.createElement("p");
    this.status.className = "pq-editor-status";
    this.status.hidden = true;
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.fileInput = this.document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.accept = ".ruletree,.rulesaid,.md,.markdown,.txt,.text,text/plain,text/markdown";
    this.fileInput.hidden = true;
    this.fileInput.addEventListener("change", () => {
      const file = this.fileInput.files?.[0];
      if (file) void this.readFile(file);
      this.fileInput.value = "";
    });
    this.panelBinding = {
      document: this.document,
      tree: this.tree,
      store: this.store,
      options,
      fileInput: this.fileInput,
      t: (key, params) => this.t(key, params),
      getMessage: () => this.message,
      getSavedAt: () => this.savedAt,
      getDraftText: () => this.draftText,
      getConnectFrom: () => this.connectFrom,
      disable: () => this.disable(),
      undo: () => this.undo(),
      redo: () => this.redo(),
      addChild: (id) => this.addChild(id),
      connect: (id) => this.connect(id),
      askRemove: (id) => this.askRemove(id),
      commit: (next, select) => this.commit(next, select),
      setFormat: (format) => this.setFormat(format),
      patchNode: (id, patch) => this.patchNode(id, patch),
      patchEdge: (from, to, patch) => this.patchEdge(from, to, patch),
      retarget: (from, to, target) => this.retarget(from, to, target),
      addLink: (from, to) => this.addLink(from, to),
      resetLayout: () => this.resetLayout(),
      select: (id) => this.select(id),
      setMessage: (message) => this.setMessage(message),
      restoreDraft: () => this.restoreDraft(),
      discardDraft: () => this.discardDraft(),
      addFirstStep: () => this.addFirstStep(),
    };
    this.panel = new EditorPanel(this.document, tree.messages, createPanelActions(this.panelBinding));
    this.panelHost().append(this.panel.element);
    tree.element.append(this.status, this.fileInput);
    this.editButton = tree.addToolbarButton({
      id: "edit",
      label: this.t("editor.edit"),
      onClick: () => (this.enabled ? this.disable() : this.enable()),
    });
    this.gestures = new EditorGestures({
      document: this.document,
      tree: this.tree,
      isEnabled: () => this.enabled,
      isConnecting: () => !!this.connectFrom,
      getDoc: () => this.store.doc,
      commit: (next, select) => this.commit(next, select),
      select: (id) => this.select(id),
      patchNode: (id, patch) => this.patchNode(id, patch),
      addLink: (from, to) => this.addLink(from, to),
      setMessage: (message) => this.setMessage(message),
      clearEdgeSelection: () => {
        this.store.selectedEdge = null;
      },
      t: (key, params) => this.t(key, params),
    });
    this.decorations = new EditorDecorations({
      document: this.document,
      tree: this.tree,
      isEnabled: () => this.enabled,
      getDoc: () => this.store.doc,
      getSelected: () => this.store.selected,
      getSelectedEdge: () => this.store.selectedEdge,
      commit: (next, select) => this.commit(next, select),
    });
    this.bind();
    this.enable();
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  getText(): string {
    return this.store.text;
  }

  getDoc(): GraphDoc {
    return this.store.doc;
  }

  private setTreeEditing(editing: boolean): void {
    const tree = this.tree as unknown as { setEditing?: (value: boolean) => void };
    tree.setEditing?.(editing);
  }

  enable(): void {
    if (this.enabled || this.destroyed) return;
    this.enabled = true;
    this.setTreeEditing(true);
    const rawEdges = this.store.doc.edges.map((edge) => ({ ...edge, sequence: false }));
    this.tree.setDoc({ ...this.store.doc, edges: rawEdges }, this.store.diagnostics);
    const draft = this.storage ? readDraft(storageOf(this.document), this.storageKey) : undefined;
    this.draftText =
      draft && draft.text.trim() && draft.text !== this.store.text ? draft.text : null;
    if (draft) this.savedAt = timeLabel(draft.savedAt);
    this.editButton?.setLabel(this.t("editor.done"));
    this.tree.setMode("edit");
    this.tree.element.classList.add("pq-editing");
    this.tree.element.setAttribute("data-editing", "");
    this.panelHost().classList.add("has-editor");
    if (!this.panel.element.isConnected) this.panelHost().append(this.panel.element);
    this.panel.open();
    this.fitLater();
    const start = getStart(this.store.doc);
    if (start) this.select(start.id);
    else this.updatePanel();
    this.decorations.decorate();
    this.showStatus();
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.setTreeEditing(false);
    this.gestures.cancelInline();
    this.gestures.cancelLink();
    this.connect(null);
    this.gestures.endDrag();
    this.gestures.endResize();
    this.panel.close();
    this.panel.element.remove();
    this.status.hidden = true;
    this.store.reset();
    this.editButton?.setLabel(this.t("editor.edit"));
    this.tree.element.classList.remove("pq-editing");
    this.tree.element.removeAttribute("data-editing");
    this.panelHost().classList.remove("has-editor");
    this.decorations.strip();
    this.tree.setMode("read");
    this.fitLater();
    this.saveDraft();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.disable();
    this.abort.abort();
    this.editButton?.remove();
    this.panel.element.remove();
    this.status.remove();
    this.fileInput.remove();
    if (this.saveTimer) this.document.defaultView?.clearTimeout(this.saveTimer);
    if (this.deleteTimer) this.document.defaultView?.clearTimeout(this.deleteTimer);
  }

  select(id: NodeId | null): void {
    this.message = null;
    this.store.selected = id && nodeById(this.store.doc, id) ? id : null;
    this.store.selectedEdge = null;
    this.tree.select(this.store.selected);
    this.decorations.decorateSelection();
    this.updatePanel();
  }

  // ---- document changes --------------------------------------------------

  /** Push one document, then apply the parsed result everywhere. */
  private commit(next: GraphDoc, select?: NodeId | null): void {
    const change = this.store.commit(next, select);
    if (change) this.apply(change);
  }

  private apply(
    change: DocumentChange,
    options: { save?: boolean; status?: boolean; select?: boolean } = {},
  ): void {
    if (change.note === "format-fallback") this.message = this.t("editor.formatFallback");
    this.tree.setDoc(change.doc, change.diagnostics, true);
    if (options.select !== false && this.store.selected) this.tree.select(this.store.selected);
    this.decorations.decorate();
    this.updatePanel();
    if (options.save !== false) this.scheduleSave();
    if (options.status !== false) this.showStatus();
    this.options.onChange?.({
      doc: change.doc,
      text: change.text,
      diagnostics: [...change.diagnostics],
    });
  }

  private undo(): void {
    this.message = null;
    const change = this.store.undo();
    if (change) this.apply(change);
  }

  private redo(): void {
    this.message = null;
    const change = this.store.redo();
    if (change) this.apply(change);
  }

  private patchNode(id: NodeId, patch: NodePatch): void {
    const outcome = this.store.patchNode(id, patch);
    if (outcome.error === "invalid") this.setMessage(this.t("editor.invalidValue"));
    else if (outcome.error === "empty") this.setMessage(this.t("editor.emptyText"));
    else if (outcome.change) this.apply(outcome.change);
  }

  private patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): void {
    const change = this.store.patchEdge(from, to, patch);
    if (change) this.apply(change);
  }

  private retarget(from: NodeId, to: NodeId, target: NodeId): void {
    const outcome = this.store.retarget(from, to, target);
    if (outcome.error) this.setMessage(this.t("editor.alreadyConnected"));
    else if (outcome.change) this.apply(outcome.change);
  }

  private addLink(from: NodeId, to: NodeId): void {
    const outcome = this.store.addLink(from, to);
    if (outcome.error) {
      this.setMessage(this.t("editor.alreadyConnected"));
      return;
    }
    if (outcome.change) this.apply(outcome.change);
    this.setMessage(this.t("editor.connected"));
  }

  private addChild(id: NodeId): void {
    const result = this.store.addChild(id, this.t("editor.newStep"));
    if (result.change) this.apply(result.change);
    this.document.defaultView?.requestAnimationFrame(() => this.gestures.startInline(result.id));
  }

  private addFirstStep(): void {
    const result = this.store.addFirstStep(this.t("editor.newStep"));
    if (result.change) this.apply(result.change);
  }

  private askRemove(id: NodeId): void {
    if (this.pendingDelete === id) {
      this.pendingDelete = null;
      this.commit(removeNode(this.store.doc, id), null);
      if (this.deleteTimer) this.document.defaultView?.clearTimeout(this.deleteTimer);
      return;
    }
    const node = nodeById(this.store.doc, id);
    this.pendingDelete = id;
    this.setMessage(
      this.t("editor.confirmDelete", {
        text: node?.text.slice(0, 40) ?? id,
        count: childrenOf(this.store.doc, id).length,
      }),
    );
    if (this.deleteTimer) this.document.defaultView?.clearTimeout(this.deleteTimer);
    this.deleteTimer = this.document.defaultView?.setTimeout(() => {
      this.pendingDelete = null;
    }, 4000);
  }

  private setFormat(format: Format): void {
    const outcome = this.store.setFormat(format);
    if (outcome.error) this.setMessage(this.t("editor.formatFallback"));
    else if (outcome.change) this.apply(outcome.change);
  }

  // ---- panel state -------------------------------------------------------

  private updatePanel(): void {
    this.panel.render(createPanelState(this.panelBinding));
  }

  private setMessage(message: string | null): void {
    this.message = message;
    this.updatePanel();
  }

  private showStatus(): void {
    // The panel shows the saved time; the status is a hidden live region.
    this.status.textContent = this.message ?? "";
    this.status.hidden = !this.message;
  }

  /** Fit again after the panel column is added or removed. */
  private fitLater(): void {
    this.document.defaultView?.requestAnimationFrame(() => {
      if (this.destroyed) return;
      this.tree.fit({ minScale: 0.75 });
    });
  }

  private resetLayout(): void {
    const change = this.store.resetLayout();
    if (!change) return;
    this.apply(change);
    this.tree.fit({ minScale: 0.75 });
  }

  // ---- connect -----------------------------------------------------------

  private connect(from: NodeId | null): void {
    this.connectFrom = from;
    this.tree.element.classList.toggle("pq-connecting", !!from);
    for (const group of this.tree.svg?.querySelectorAll<SVGGElement>(".pq-node") ?? []) {
      group.classList.toggle("is-connect-target", !!from && group.dataset.nodeId !== from);
    }
    this.updatePanel();
  }

  // ---- files -------------------------------------------------------------
  private async readFile(file: File): Promise<void> {
    const text = await readFileText(file);
    if (text === undefined) this.setMessage(this.t("editor.readFailed"));
    else this.loadText(text, file.name);
  }

  private loadText(text: string, filename?: string): void {
    this.apply(this.store.loadText(text, filename), { status: false, select: false });
  }

  private scheduleSave(): void {
    if (!this.storage) return;
    const view = this.document.defaultView;
    if (this.saveTimer) view?.clearTimeout(this.saveTimer);
    this.saveTimer = view?.setTimeout(() => this.saveDraft(), 300);
  }

  private saveDraft(): void {
    if (!this.storage) return;
    try {
      storageOf(this.document)?.setItem(
        this.storageKey,
        JSON.stringify({ text: this.store.text, savedAt: Date.now() } satisfies Draft),
      );
      this.savedAt = timeLabel(Date.now());
      this.showStatus();
    } catch {
      // A full or disabled storage is not an error for the editor.
    }
  }

  private restoreDraft(): void {
    if (this.draftText === null) return;
    const text = this.draftText;
    this.draftText = null;
    this.apply(this.store.restore(text), { save: false, status: false, select: false });
  }

  private discardDraft(): void {
    this.draftText = null;
    try {
      storageOf(this.document)?.removeItem(this.storageKey);
    } catch {
      // Ignore storage failures.
    }
    this.updatePanel();
  }

  // ---- events ------------------------------------------------------------

  private bind(): void {
    bindEditorEvents({
      document: this.document,
      element: this.tree.element,
      tree: this.tree,
      signal: this.abort.signal,
      gestures: this.gestures,
      isEnabled: () => this.enabled,
      getConnecting: () => this.connectFrom,
      getDoc: () => this.store.doc,
      getSelected: () => this.store.selected,
      getSelectedEdge: () => this.store.selectedEdge,
      setSelected: (id) => {
        this.store.selected = id;
      },
      setSelectedEdge: (edge) => {
        this.store.selectedEdge = edge;
      },
      select: (id) => this.select(id),
      connect: (from) => this.connect(from),
      addLink: (from, to) => this.addLink(from, to),
      undo: () => this.undo(),
      redo: () => this.redo(),
      commit: (next, select) => this.commit(next, select),
      setMessage: (message) => this.setMessage(message),
      updatePanel: () => this.updatePanel(),
      decorateSelection: () => this.decorations.decorateSelection(),
      readFile: (file) => void this.readFile(file),
      t: (key, params) => this.t(key, params),
    });
    this.tree.on("nodeclick", ({ node }) => {
      if (!this.enabled) return;
      this.store.selected = node.id;
      this.store.selectedEdge = null;
      this.decorations.decorateSelection();
      this.updatePanel();
    });
    this.tree.on("render", () => this.decorations.decorate());
    this.tree.on("messages", () => {
      // A lazy table can arrive after the editor is built. Relabel the panel
      // and the extra toolbar button, then keep the current edit state.
      this.panel.setMessages(this.tree.messages);
      this.editButton?.setLabel(this.t(this.enabled ? "editor.done" : "editor.edit"));
      this.updatePanel();
      this.document.defaultView?.requestAnimationFrame(() => this.decorations.decorate());
    });
    this.tree.on("settings", () => {
      this.document.defaultView?.requestAnimationFrame(() => this.decorations.decorate());
    });
  }

  /** The panel sits inside the stage, so it never covers the toolbar. */
  private panelHost(): HTMLElement {
    return this.tree.element.querySelector<HTMLElement>(".pq-stage") ?? this.tree.element;
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.tree.messages, key, params);
  }
}

/** Public entry: enable editing now and return the handle. */
export function enableEditing(tree: Diagram, options: EditorOptions = {}): EditorHandle {
  return new Editor(tree, options);
}

export { EditorPanel } from "./panel";
export { History } from "./history";
