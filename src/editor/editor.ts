/**
 * M6 editor: inline editing, drag and resize, connect mode, undo, drafts,
 * save and share. It is an add-on over the core: `Diagram` owns the document
 * and the render, the editor owns the text and the panel.
 */
import type { Diagram, ToolbarButtonHandle } from "../core";
import type { Diagnostic, Format, GraphDoc, NodeId } from "../model/types";
import type { NodeBox } from "../layout";
import type { EdgePatch, NodePatch } from "../model/ops";
import {
  addEdge,
  addNode,
  moveNode,
  removeEdge,
  removeNode,
  resizeNode,
  setDocFormat,
  setStart,
  updateEdge,
  updateNode,
} from "../model/ops";
import { childrenOf, getStart, nodeById } from "../model/doc";
import { parse, stringify, stringifyChecked } from "../parser";
import { SHARE_HASH_KEY, SHARE_MAX_LENGTH, encodeShare, hashText } from "../share";
import { downloadBlob, nameFor } from "../render";
import { isTextField } from "../interact/dom";
import { translate } from "../i18n/translate";
import { History } from "./history";
import { EditorPanel, type EditorPanelState } from "./panel";

const SVG_NS = "http://www.w3.org/2000/svg";
const STORAGE_PREFIX = "pq-gametrees:";

export interface EditorOptions {
  /** The canonical text to start from. Defaults to a stringify of the current document. */
  text?: string;
  /** Source URL, when the tree came from a file. */
  src?: string;
  /** File name used for format inference. */
  filename?: string;
  /** Force the source format. */
  format?: Format;
  /** Keep a local draft. Default true. */
  storage?: boolean;
  /** Storage key. Defaults to src, else a hash of the initial text. */
  docKey?: string;
  /** Called after every committed edit. */
  onChange?: (state: EditorState) => void;
}

export interface EditorState {
  doc: GraphDoc;
  text: string;
  diagnostics: Diagnostic[];
}

export interface EditorHandle {
  enable(): void;
  disable(): void;
  readonly isEnabled: boolean;
  getText(): string;
  getDoc(): GraphDoc;
  select(id: NodeId | null): void;
  destroy(): void;
}

interface Draft {
  text: string;
  savedAt: number;
}

function formatOf(text: string, format?: Format, filename?: string): Format {
  if (format) return format;
  if (filename && /\.(md|markdown)$/i.test(filename)) return "headings";
  if (/^\s*---[\s\S]*?\nformat:\s*headings/m.test(text)) return "headings";
  return "outline";
}

function storageOf(document: Document): Storage | undefined {
  try {
    return document.defaultView?.localStorage;
  } catch {
    return undefined;
  }
}

function readDraft(storage: Storage | undefined, key: string): Draft | undefined {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (typeof parsed.text !== "string") return undefined;
    return { text: parsed.text, savedAt: Number(parsed.savedAt) || Date.now() };
  } catch {
    return undefined;
  }
}

/** The editor over one Diagram. The core never imports this class. */
export class Editor implements EditorHandle {
  readonly tree: Diagram;
  private readonly options: EditorOptions;
  private readonly document: Document;
  private readonly history = new History<GraphDoc>(50);
  private readonly panel: EditorPanel;
  private readonly status: HTMLParagraphElement;
  private readonly fileInput: HTMLInputElement;
  private readonly abort = new AbortController();
  private readonly storageKey: string;
  private readonly label: string;

  private text: string;
  private doc: GraphDoc;
  private diagnostics: Diagnostic[];
  private format: Format;
  private selected: NodeId | null = null;
  private selectedEdge: { from: NodeId; to: NodeId } | null = null;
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
  private inline?: { id: NodeId; field: HTMLTextAreaElement };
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

  constructor(tree: Diagram, options: EditorOptions = {}) {
    this.tree = tree;
    this.options = options;
    this.document = tree.element.ownerDocument;
    this.doc = tree.doc;
    this.diagnostics = tree.diagnostics;
    this.text =
      options.text ??
      stringify(tree.doc, { format: tree.doc.format });
    this.format = formatOf(this.text, options.format, options.filename);
    this.label = options.docKey ?? options.src ?? `draft-${hashText(this.text)}`;
    this.storageKey = `${STORAGE_PREFIX}${this.label}`;
    this.storage = options.storage !== false;
    this.panel = new EditorPanel(this.document, tree.messages, this.panelActions());
    this.panel.element.addEventListener("keydown", (event) => event.stopPropagation());
    this.status = this.document.createElement("p");
    this.status.className = "pq-editor-status";
    this.status.hidden = true;
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.fileInput = this.document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.accept = ".gametree,.md,.gametree.md,text/plain";
    this.fileInput.hidden = true;
    this.fileInput.addEventListener("change", () => {
      const file = this.fileInput.files?.[0];
      if (file) void this.readFile(file);
      this.fileInput.value = "";
    });
    this.panelHost().append(this.panel.element);
    tree.element.append(this.status, this.fileInput);
    this.editButton = tree.addToolbarButton({
      id: "edit",
      label: this.t("editor.edit"),
      onClick: () => (this.enabled ? this.disable() : this.enable()),
    });
    this.bind();
    this.enable();
  }

  private storage: boolean;

  get isEnabled(): boolean {
    return this.enabled;
  }

  getText(): string {
    return this.text;
  }

  getDoc(): GraphDoc {
    return this.doc;
  }

  private setTreeEditing(editing: boolean): void {
    const tree = this.tree as unknown as { setEditing?: (value: boolean) => void };
    tree.setEditing?.(editing);
  }

  enable(): void {
    if (this.enabled || this.destroyed) return;
    this.enabled = true;
    this.setTreeEditing(true);
    const rawEdges = this.doc.edges.map((edge) => ({ ...edge, sequence: false }));
    this.tree.setDoc({ ...this.doc, edges: rawEdges }, this.diagnostics);
    const draft = this.storage ? readDraft(storageOf(this.document), this.storageKey) : undefined;
    this.draftText = draft && draft.text.trim() && draft.text !== this.text ? draft.text : null;
    if (draft) this.savedAt = this.timeLabel(draft.savedAt);
    this.editButton?.setLabel(this.t("editor.done"));
    this.tree.setMode("edit");
    this.tree.element.classList.add("pq-editing");
    this.tree.element.setAttribute("data-editing", "");
    this.panelHost().classList.add("has-editor");
    if (!this.panel.element.isConnected) this.panelHost().append(this.panel.element);
    this.panel.open();
    this.fitLater();
    const start = getStart(this.doc);
    if (start) this.select(start.id);
    else this.updatePanel();
    this.decorate();
    this.showStatus();
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.setTreeEditing(false);
    this.cancelInline();
    this.cancelLink();
    this.edgePull = undefined;
    this.connect(null);
    this.endDrag();
    this.endResize();
    this.panel.close();
    this.panel.element.remove();
    this.status.hidden = true;
    this.history.reset();
    this.editButton?.setLabel(this.t("editor.edit"));
    this.tree.element.classList.remove("pq-editing");
    this.tree.element.removeAttribute("data-editing");
    this.panelHost().classList.remove("has-editor");
    this.stripDecorations();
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
    this.selected = id && nodeById(this.doc, id) ? id : null;
    this.selectedEdge = null;
    this.tree.select(this.selected);
    this.decorateSelection();
    this.updatePanel();
  }

  // ---- document changes --------------------------------------------------

  private commit(next: GraphDoc, select?: NodeId | null): void {
    if (next === this.doc) return;
    this.history.push(this.doc);
    this.load(next, select);
  }

  private load(next: GraphDoc, select?: NodeId | null): void {
    if (select !== undefined) this.selected = select;
    if (this.selected && !nodeById(next, this.selected)) this.selected = null;
    if (
      this.selectedEdge &&
      !next.edges.some(
        (edge) => edge.from === this.selectedEdge?.from && edge.to === this.selectedEdge?.to,
      )
    ) {
      this.selectedEdge = null;
    }
    const checked = stringifyChecked(next, { format: this.format });
    let format = this.format;
    if (checked.diagnostics.some((diagnostic) => diagnostic.code === "W_FORMAT_FALLBACK")) {
      format = "outline";
      this.message = this.t("editor.formatFallback");
    }
    const text = checked.text;
    const result = parse(text, { format, filename: this.options.filename });
    this.format = format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    this.tree.setDoc(result.doc, result.diagnostics);
    if (this.selected) this.tree.select(this.selected);
    this.decorate();
    this.updatePanel();
    this.scheduleSave();
    this.showStatus();
    this.options.onChange?.({ doc: this.doc, text: this.text, diagnostics: [...this.diagnostics] });
  }

  private undo(): void {
    const previous = this.history.undo(this.doc);
    if (!previous) return;
    this.load(previous);
  }

  private redo(): void {
    const next = this.history.redo(this.doc);
    if (!next) return;
    this.load(next);
  }

  private patchNode(id: NodeId, patch: NodePatch): void {
    const current = nodeById(this.doc, id);
    if (!current) return;
    if (
      Object.keys(patch).every((key) => key === "text") &&
      patch.text !== undefined &&
      patch.text.trim() === current.text
    ) {
      return;
    }
    const next = updateNode(this.doc, id, patch);
    if (next === this.doc) {
      this.setMessage(this.t("editor.invalidValue"));
      return;
    }
    if (patch.text !== undefined && !patch.text.trim()) {
      this.setMessage(this.t("editor.emptyText"));
      return;
    }
    this.commit(next, id);
  }

  private patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): void {
    this.commit(updateEdge(this.doc, from, to, patch), this.selected);
  }

  private retarget(from: NodeId, to: NodeId, target: NodeId): void {
    if (target === from || target === to) return;
    const edge = this.doc.edges.find((candidate) => candidate.from === from && candidate.to === to);
    if (!edge) return;
    const removed = removeEdge(this.doc, from, to);
    const added = addEdge(removed, from, target, edge.label);
    if (!added.added) {
      this.setMessage(this.t("editor.alreadyConnected"));
      return;
    }
    const next = updateEdge(added.doc, from, target, {
      icon: edge.icon ?? null,
      style: edge.style ?? null,
      dash: edge.dash ?? null,
      arrow: edge.arrow ?? null,
      width: edge.width ?? null,
      ports: edge.ports ?? null,
      labelPos: edge.labelPos ?? null,
    });
    this.commit(next, from);
  }

  private addLink(from: NodeId, to: NodeId): void {
    const added = addEdge(this.doc, from, to);
    if (!added.added) {
      this.setMessage(this.t("editor.alreadyConnected"));
      return;
    }
    this.commit(added.doc, to);
    this.setMessage(this.t("editor.connected"));
  }

  private addChild(id: NodeId): void {
    const result = addNode(this.doc, { parentId: id, text: this.t("editor.newStep") });
    this.commit(result.doc, result.id);
    const view = this.document.defaultView;
    view?.requestAnimationFrame(() => this.startInline(result.id));
  }

  private addFirstStep(): void {
    const result = addNode(this.doc, { text: this.t("editor.newStep") });
    this.commit(result.doc, result.id);
  }

  private askRemove(id: NodeId): void {
    if (this.pendingDelete === id) {
      this.pendingDelete = null;
      this.commit(removeNode(this.doc, id), null);
      if (this.deleteTimer) this.document.defaultView?.clearTimeout(this.deleteTimer);
      return;
    }
    const node = nodeById(this.doc, id);
    this.pendingDelete = id;
    this.setMessage(
      this.t("editor.confirmDelete", {
        text: node?.text.slice(0, 40) ?? id,
        count: childrenOf(this.doc, id).length,
      }),
    );
    if (this.deleteTimer) this.document.defaultView?.clearTimeout(this.deleteTimer);
    this.deleteTimer = this.document.defaultView?.setTimeout(() => {
      this.pendingDelete = null;
    }, 4000);
  }

  private setFormat(format: Format): void {
    if (format === this.format) return;
    const checked = stringifyChecked(this.doc, { format });
    if (checked.diagnostics.some((diagnostic) => diagnostic.code === "W_FORMAT_FALLBACK")) {
      this.setMessage(this.t("editor.formatFallback"));
      return;
    }
    this.history.push(this.doc);
    this.format = format;
    this.doc = setDocFormat(this.doc, format);
    this.load(this.doc);
  }

  // ---- panel state -------------------------------------------------------

  private updatePanel(): void {
    this.panel.render(this.panelState());
  }

  private panelState(): EditorPanelState {
    return {
      doc: this.doc,
      selected: this.selected,
      edge: this.selectedEdge,
      connectFrom: this.connectFrom,
      format: this.format,
      canUndo: this.history.canUndo,
      canRedo: this.history.canRedo,
      canResetLayout: this.doc.nodes.some((node) => !!node.pos || !!node.size),
      savedAt: this.savedAt,
      src: !!this.options.src,
      shared: !!this.options.src === false && this.tree.element.hasAttribute("data-shared"),
      diagnostics: this.diagnostics,
      draft: this.draftText,
      message: this.message,
    };
  }

  private panelActions() {
    return {
      close: () => this.disable(),
      undo: () => this.undo(),
      redo: () => this.redo(),
      addChild: (id: NodeId) => this.addChild(id),
      connect: (id: NodeId | null) => this.connect(id),
      removeNode: (id: NodeId) => this.askRemove(id),
      setStart: (id: NodeId) => this.commit(setStart(this.doc, id), id),
      setFormat: (format: Format) => this.setFormat(format),
      patchNode: (id: NodeId, patch: NodePatch) => this.patchNode(id, patch),
      patchEdge: (from: NodeId, to: NodeId, patch: EdgePatch) =>
        this.patchEdge(from, to, patch),
      retarget: (from: NodeId, to: NodeId, target: NodeId) => this.retarget(from, to, target),
      removeEdge: (from: NodeId, to: NodeId) => {
        this.selectedEdge = null;
        this.commit(removeEdge(this.doc, from, to), this.selected);
      },
      addLink: (from: NodeId, to: NodeId) => this.addLink(from, to),
      resetNode: (id: NodeId) => {
        let next = moveNode(this.doc, id, null);
        next = resizeNode(next, id, null);
        this.commit(next, id);
      },
      resetLayout: () => this.resetLayout(),
      select: (id: NodeId | null) => this.select(id),
      download: () => this.download(),
      copy: () => void this.copy(),
      share: () => void this.share(),
      loadFile: () => this.fileInput.click(),
      print: () => this.tree.print(),
      svg: () => this.tree.downloadSVG(),
      png: () => void this.tree.downloadPNG(),
      restoreDraft: () => this.restoreDraft(),
      discardDraft: () => this.discardDraft(),
      addFirstStep: () => this.addFirstStep(),
    };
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
      this.tree.fit();
    });
  }

  private resetLayout(): void {
    let next = this.doc;
    for (const node of this.doc.nodes) {
      if (node.pos) next = moveNode(next, node.id, null);
      if (node.size) next = resizeNode(next, node.id, null);
    }
    if (next === this.doc) return;
    this.commit(next, this.selected);
    this.tree.fit();
  }

  // ---- connect, drag, resize, inline text --------------------------------

  private connect(from: NodeId | null): void {
    this.connectFrom = from;
    this.tree.element.classList.toggle("pq-connecting", !!from);
    for (const group of this.tree.svg?.querySelectorAll<SVGGElement>(".pq-node") ?? []) {
      group.classList.toggle("is-connect-target", !!from && group.dataset.nodeId !== from);
    }
    this.updatePanel();
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.enabled || event.button !== 0) return;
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
    if (this.connectFrom) return;
    const box = this.tree.layoutResult?.boxes.get(id);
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

  private onPointerMove(event: PointerEvent): void {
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
      const box = this.tree.layoutResult?.boxes.get(this.linking.from);
      if (point && box) {
        this.linking.line.setAttribute(
          "d",
          `M ${box.x + box.w} ${box.y} L ${point.x} ${point.y}`,
        );
      }
      return;
    }
    if (this.drag && this.drag.pointerId === event.pointerId) {
      const dx = (event.clientX - this.drag.startX) / Math.max(0.2, this.tree.zoom);
      const dy = (event.clientY - this.drag.startY) / Math.max(0.2, this.tree.zoom);
      if (Math.abs(dx) + Math.abs(dy) > 2) this.drag.moved = true;
      const x = Math.round((this.drag.boardX + dx) / 8) * 8;
      const y = Math.round((this.drag.boardY + dy) / 8) * 8;
      const node = this.nodeGroup(this.drag.id);
      if (node) node.setAttribute("transform", `translate(${x} ${y})`);
      return;
    }
    if (this.resize && this.resize.pointerId === event.pointerId) {
      const zoom = Math.max(0.2, this.tree.zoom);
      const width = Math.max(40, Math.round((this.resize.width + (event.clientX - this.resize.startX) / zoom) / 4) * 4);
      const height = Math.max(40, Math.round((this.resize.height + (event.clientY - this.resize.startY) / zoom) / 4) * 4);
      this.resize.preview.style.width = `${width * zoom}px`;
      this.resize.preview.style.height = `${height * zoom}px`;
    }
  }

  private onPointerUp(event: PointerEvent): void {
    if (this.edgePull && this.edgePull.pointerId === event.pointerId) {
      const pull = this.edgePull;
      this.edgePull = undefined;
      pull.group.classList.remove("is-pulling");
      if (pull.moved) {
        event.preventDefault();
        this.selectedEdge = null;
        this.commit(removeEdge(this.doc, pull.from, pull.to), null);
        this.setMessage(this.t("editor.deletedEdge"));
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
        const box = this.tree.layoutResult?.boxes.get(id);
        const nodeBox = node?.getAttribute("transform")?.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
        if (box && nodeBox) {
          const x = Number(nodeBox[1]) + box.w / 2;
          const y = Number(nodeBox[2]) + box.h / 2;
          this.commit(moveNode(this.doc, id, { x, y }), id);
          this.setMessage(this.t("editor.pinned"));
        }
      }
      return;
    }
    if (this.resize && this.resize.pointerId === event.pointerId) {
      const zoom = Math.max(0.2, this.tree.zoom);
      const width = Math.max(40, Math.round((this.resize.width + (event.clientX - this.resize.startX) / zoom) / 4) * 4);
      const height = Math.max(40, Math.round((this.resize.height + (event.clientY - this.resize.startY) / zoom) / 4) * 4);
      const { id } = this.resize;
      this.endResize();
      this.commit(resizeNode(this.doc, id, { w: width, h: height }), id);
    }
  }

  private startResize(id: NodeId, event: PointerEvent): void {
    const box = this.tree.layoutResult?.boxes.get(id);
    const group = this.nodeGroup(id);
    if (!box || !group) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = group.getBoundingClientRect();
    const host = this.tree.element.getBoundingClientRect();
    const preview = this.document.createElement("div");
    preview.className = "pq-editor-resize-preview";
    preview.style.insetInlineStart = `${rect.left - host.left}px`;
    preview.style.insetBlockStart = `${rect.top - host.top}px`;
    preview.style.width = `${rect.width}px`;
    preview.style.height = `${rect.height}px`;
    this.tree.element.append(preview);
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

  private endResize(): void {
    this.resize?.preview.remove();
    this.resize = undefined;
  }

  private startLink(id: NodeId, event: PointerEvent): void {
    const svg = this.tree.svg;
    const box = this.tree.layoutResult?.boxes.get(id);
    if (!svg || !box) return;
    event.preventDefault();
    event.stopPropagation();
    const line = this.document.createElementNS(SVG_NS, "path");
    line.setAttribute("class", "pq-editor-link-line");
    line.setAttribute("d", `M ${box.x + box.w} ${box.y} L ${box.x + box.w} ${box.y}`);
    svg.append(line);
    try {
      (event.target as Element | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // The element listeners still finish the link without capture.
    }
    this.linking = { from: id, pointerId: event.pointerId, line };
    this.tree.element.classList.add("pq-linking");
  }

  private endLink(event: PointerEvent): void {
    const linking = this.linking;
    if (!linking) return;
    this.cancelLink();
    const target = this.document.elementFromPoint(event.clientX, event.clientY);
    const node = target?.closest<SVGGElement>(".pq-node");
    const id = node?.dataset.nodeId;
    if (id) {
      this.addLink(linking.from, id);
      return;
    }
    // Released on empty canvas: add a step at that point and connect it.
    if (!target?.closest(".pq-canvas")) return;
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(this.doc, { text: this.t("editor.newStep") });
    let next = moveNode(result.doc, result.id, {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    });
    next = addEdge(next, linking.from, result.id).doc;
    this.commit(next, result.id);
    this.document.defaultView?.requestAnimationFrame(() => this.startInline(result.id));
  }

  private cancelLink(): void {
    this.linking?.line.remove();
    this.linking = undefined;
    this.tree.element.classList.remove("pq-linking");
  }

  /** Map a screen point to the board, using any drawn node as the anchor. */
  private boardPoint(clientX: number, clientY: number): { x: number; y: number } | null {
    const result = this.tree.layoutResult;
    const anchor = result ? [...result.boxes.entries()][0] : undefined;
    if (!anchor) return null;
    const group = this.nodeGroup(anchor[0]);
    const shape = group?.querySelector<SVGGraphicsElement>(".pq-node-shape") ?? group;
    const rect = shape?.getBoundingClientRect();
    if (!rect) return null;
    const zoom = Math.max(0.2, this.tree.zoom);
    return {
      x: anchor[1].x + (clientX - rect.left) / zoom,
      y: anchor[1].y + (clientY - rect.top) / zoom,
    };
  }

  private addNodeAt(event: MouseEvent): void {
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(this.doc, { text: this.t("editor.newStep") });
    const center = {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    };
    const id = result.id;
    this.commit(moveNode(result.doc, id, center), id);
    this.document.defaultView?.requestAnimationFrame(() => this.startInline(id));
  }

  /** Double-click a line: put a new step in the middle of that link. */
  private insertOnEdge(from: NodeId, to: NodeId, event: MouseEvent): void {
    const edge = this.doc.edges.find((candidate) => candidate.from === from && candidate.to === to);
    if (!edge) return;
    const point = this.boardPoint(event.clientX, event.clientY);
    if (!point) return;
    const result = addNode(this.doc, { text: this.t("editor.newStep") });
    let next = moveNode(result.doc, result.id, {
      x: Math.round(point.x / 8) * 8,
      y: Math.round(point.y / 8) * 8,
    });
    next = removeEdge(next, from, to);
    next = addEdge(next, from, result.id, edge.label).doc;
    next = addEdge(next, result.id, to).doc;
    this.commit(next, result.id);
    this.setMessage(this.t("editor.splitEdge"));
    this.document.defaultView?.requestAnimationFrame(() => this.startInline(result.id));
  }

  private endDrag(): void {
    if (this.drag) this.nodeGroup(this.drag.id)?.classList.remove("is-dragging");
    this.drag = undefined;
  }

  private startInline(id: NodeId): void {
    if (!this.enabled) return;
    this.cancelInline();
    const node = nodeById(this.doc, id);
    const group = this.nodeGroup(id);
    if (!node || !group) return;
    const shape = group.querySelector<SVGGraphicsElement>(".pq-node-shape") ?? group;
    const rect = shape.getBoundingClientRect();
    const host = this.tree.element.getBoundingClientRect();
    const zoom = Math.max(0.2, this.tree.zoom);
    const computed = this.document.defaultView?.getComputedStyle(this.tree.element);
    const fontSize = Number.parseFloat(computed?.getPropertyValue("--pq-tree-font-size") ?? "15") || 15;
    const field = this.document.createElement("textarea");
    field.className = "pq-editor-inline";
    field.value = node.text;
    field.rows = 2;
    field.style.insetInlineStart = `${rect.left - host.left}px`;
    field.style.insetBlockStart = `${rect.top - host.top}px`;
    field.style.width = `${Math.max(80, rect.width)}px`;
    field.style.height = `${Math.max(32, rect.height)}px`;
    field.style.fontSize = `${fontSize * zoom}px`;
    field.style.lineHeight = String(computed?.lineHeight ?? 1.35);
    field.setAttribute("aria-label", this.t("editor.text"));
    this.tree.element.append(field);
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
        this.patchNode(id, patch);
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
    field.focus();
    field.select();
  }

  private cancelInline(): void {
    if (!this.inline) return;
    const field = this.inline.field;
    this.inline = undefined;
    field.remove();
  }

  private nodeGroup(id: NodeId): SVGGElement | null {
    return this.tree.getNodeElement(id);
  }

  /** The panel sits inside the stage, so it never covers the toolbar. */
  private panelHost(): HTMLElement {
    return this.tree.element.querySelector<HTMLElement>(".pq-stage") ?? this.tree.element;
  }

  private decorate(): void {
    const svg = this.tree.svg;
    if (!this.enabled || !svg) return;
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-node")) {
      const id = group.dataset.nodeId;
      const box = id ? this.tree.layoutResult?.boxes.get(id) : undefined;
      if (!id || !box) continue;
      this.addLinkHandle(group, box);
      if (id === this.selected) this.addResizeHandle(group, box, id);
    }
    // A broken image must not leave an empty hole: draw a placeholder frame.
    for (const image of svg.querySelectorAll<SVGImageElement>("image.pq-node-media")) {
      if (image.dataset.errorBound) continue;
      image.dataset.errorBound = "1";
      image.addEventListener(
        "error",
        () => {
          image.classList.add("is-broken");
          const fallback = this.document.createElementNS(SVG_NS, "rect");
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

  private stripDecorations(): void {
    const svg = this.tree.svg;
    if (!svg) return;
    for (const handle of svg.querySelectorAll(".pq-resize-handle, .pq-link-handle, .pq-edge-hit, .pq-editor-link-line")) {
      handle.remove();
    }
    for (const group of svg.querySelectorAll(".pq-node, .pq-edge")) {
      group.classList.remove("is-edit-selected", "is-connect-target");
    }
  }

  /** Every node can start a link; the handle shows on hover and on selection. */
  private addLinkHandle(group: SVGGElement, box: NodeBox): void {
    if (group.querySelector(".pq-link-handle")) return;
    const link = this.document.createElementNS(SVG_NS, "circle");
    link.setAttribute("class", "pq-link-handle");
    link.setAttribute("cx", String(box.w));
    link.setAttribute("cy", "0");
    link.setAttribute("r", "7");
    group.append(link);
  }

  /** The resize grip belongs to the selected node only. */
  private addResizeHandle(group: SVGGElement, box: NodeBox, id: NodeId): void {
    if (group.querySelector(".pq-resize-handle")) return;
    const handle = this.document.createElementNS(SVG_NS, "rect");
    handle.setAttribute("class", "pq-resize-handle");
    handle.setAttribute("x", String(box.w - 9));
    handle.setAttribute("y", String(box.h - 9));
    handle.setAttribute("width", "16");
    handle.setAttribute("height", "16");
    handle.setAttribute("rx", "3");
    handle.addEventListener("dblclick", (event) => {
      event.stopPropagation();
      this.commit(resizeNode(this.doc, id, null), id);
    });
    group.append(handle);
  }

  private decorateSelection(): void {
    const svg = this.tree.svg;
    if (!svg) return;
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-node")) {
      const selected = group.dataset.nodeId === this.selected;
      group.classList.toggle("is-edit-selected", selected);
      if (!selected) {
        group.querySelector(".pq-resize-handle")?.remove();
      } else {
        const id = group.dataset.nodeId;
        const box = id ? this.tree.layoutResult?.boxes.get(id) : undefined;
        if (id && box) {
          this.addLinkHandle(group, box);
          this.addResizeHandle(group, box, id);
        }
      }
    }
    for (const group of svg.querySelectorAll<SVGGElement>(".pq-edge")) {
      group.classList.toggle(
        "is-edit-selected",
        !!this.selectedEdge &&
          group.dataset.edgeFrom === this.selectedEdge.from &&
          group.dataset.edgeTo === this.selectedEdge.to,
      );
    }
  }

  // ---- save, share, files ------------------------------------------------

  private download(): void {
    const extension = this.format === "headings" ? ".gametree.md" : ".gametree";
    const title = this.doc.meta.title ?? this.t("editor.untitled");
    downloadBlob(
      new Blob([this.text], { type: "text/plain;charset=utf-8" }),
      `${nameFor(title)}${extension}`,
    );
    this.setMessage(this.t("editor.downloaded"));
  }

  private async copy(): Promise<void> {
    try {
      await this.document.defaultView?.navigator.clipboard?.writeText(this.text);
      this.setMessage(this.t("editor.copied"));
    } catch {
      this.setMessage(this.t("editor.copyFailed"));
    }
  }

  private async share(): Promise<void> {
    if (this.text.length > SHARE_MAX_LENGTH) {
      this.setMessage(this.t("editor.shareTooLarge"));
      return;
    }
    const encoded = encodeShare(this.text);
    const view = this.document.defaultView;
    if (!encoded || !view) {
      this.setMessage(this.t("editor.shareTooLarge"));
      return;
    }
    const url = new URL(view.location.href);
    url.hash = `${SHARE_HASH_KEY}=${encoded}`;
    try {
      view.history.replaceState(null, "", url);
      await view.navigator.clipboard?.writeText(url.toString());
      this.setMessage(this.t("editor.shared"));
    } catch {
      this.setMessage(this.t("editor.shareReady"));
    }
  }

  private async readFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      this.loadText(text, file.name);
    } catch {
      this.setMessage(this.t("editor.readFailed"));
    }
  }

  private loadText(text: string, filename?: string): void {
    this.history.push(this.doc);
    const format = formatOf(text, undefined, filename);
    const result = parse(text, { format, filename });
    this.format = result.doc.format ?? format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    this.selected = null;
    this.selectedEdge = null;
    this.tree.setDoc(result.doc, result.diagnostics);
    this.decorate();
    this.updatePanel();
    this.scheduleSave();
    this.options.onChange?.({ doc: this.doc, text: this.text, diagnostics: [...this.diagnostics] });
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
        JSON.stringify({ text: this.text, savedAt: Date.now() } satisfies Draft),
      );
      this.savedAt = this.timeLabel(Date.now());
      this.showStatus();
    } catch {
      // A full or disabled storage is not an error for the editor.
    }
  }

  private restoreDraft(): void {
    if (this.draftText === null) return;
    const text = this.draftText;
    this.draftText = null;
    this.history.push(this.doc);
    const result = parse(text, { format: this.format, filename: this.options.filename });
    this.format = result.doc.format ?? this.format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    this.tree.setDoc(result.doc, result.diagnostics);
    this.decorate();
    this.updatePanel();
    this.options.onChange?.({ doc: this.doc, text: this.text, diagnostics: [...this.diagnostics] });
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

  private timeLabel(value: number): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value));
    } catch {
      return new Date(value).toISOString().slice(11, 16);
    }
  }

  // ---- events ------------------------------------------------------------

  private bind(): void {
    const signal = this.abort.signal;
    const element = this.tree.element;
    element.addEventListener("pointerdown", (event) => this.onPointerDown(event), {
      capture: true,
      signal,
    });
    element.addEventListener("pointermove", (event) => this.onPointerMove(event), { signal });
    element.addEventListener("pointerup", (event) => this.onPointerUp(event), { signal });
    element.addEventListener("pointercancel", (event) => this.onPointerUp(event), { signal });
    element.addEventListener(
      "dblclick",
      (event) => {
        if (!this.enabled) return;
        const target = event.target as Element | null;
        if (!target || target.closest(".pq-resize-handle")) return;
        const node = target.closest<SVGGElement>(".pq-node");
        const id = node?.dataset.nodeId;
        if (id) {
          event.preventDefault();
          event.stopPropagation();
          this.select(id);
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
      },
      { capture: true, signal },
    );
    element.addEventListener("click", (event) => this.onClick(event), { signal });
    element.addEventListener("keydown", (event) => this.onKeyDown(event), { signal });
    // Undo must work when focus sits on the panel or the page body.
    this.document.addEventListener("keydown", (event) => this.onKeyDown(event), { signal });
    element.addEventListener("dragover", (event) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    }, { signal });
    element.addEventListener("drop", (event) => {
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      event.preventDefault();
      void this.readFile(file);
    }, { signal });
    this.tree.on("nodeclick", ({ node }) => {
      if (!this.enabled) return;
      this.selected = node.id;
      this.selectedEdge = null;
      this.decorateSelection();
      this.updatePanel();
    });
    this.tree.on("render", () => this.decorate());
    this.tree.on("messages", () => {
      // A lazy table can arrive after the editor is built. Relabel the panel
      // and the extra toolbar button, then keep the current edit state.
      this.panel.setMessages(this.tree.messages);
      this.editButton?.setLabel(this.t(this.enabled ? "editor.done" : "editor.edit"));
      this.updatePanel();
      this.document.defaultView?.requestAnimationFrame(() => this.decorate());
    });
    this.tree.on("settings", () => {
      this.document.defaultView?.requestAnimationFrame(() => this.decorate());
    });
  }

  private onClick(event: MouseEvent): void {
    if (!this.enabled) return;
    const target = event.target as Element | null;
    if (!target || !target.isConnected) return;
    if (target.closest(".pq-editor, .pq-toolbar, .pq-settings, .pq-detail, .pq-walk")) return;
    const edgeGroup = target.closest<SVGGElement>(".pq-edge");
    if (edgeGroup?.dataset.edgeFrom && edgeGroup.dataset.edgeTo) {
      this.selectedEdge = {
        from: edgeGroup.dataset.edgeFrom,
        to: edgeGroup.dataset.edgeTo,
      };
      this.selected = null;
      this.updatePanel();
      this.decorateSelection();
      return;
    }
    const node = target.closest<SVGGElement>(".pq-node");
    const id = node?.dataset.nodeId;
    if (!id) {
      this.select(null);
      return;
    }
    if (this.connectFrom) {
      const from = this.connectFrom;
      this.connect(null);
      this.addLink(from, id);
      return;
    }
    this.selected = id;
    this.selectedEdge = null;
    this.decorateSelection();
    this.updatePanel();
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.enabled || event.defaultPrevented) return;
    if (isTextField(event.target)) return;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && (event.key === "z" || event.key === "Z")) {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (mod && (event.key === "y" || event.key === "Y")) {
      event.preventDefault();
      this.redo();
      return;
    }
    if (event.key === "Escape") {
      if (this.linking) {
        this.cancelLink();
        event.preventDefault();
        return;
      }
      if (this.inline) {
        this.cancelInline();
        event.preventDefault();
        return;
      }
      if (this.connectFrom) {
        this.connect(null);
        event.preventDefault();
        return;
      }
      if (this.selected || this.selectedEdge) {
        this.selected = null;
        this.selectedEdge = null;
        this.tree.select(null);
        this.decorateSelection();
        this.updatePanel();
        event.preventDefault();
      }
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      if (this.selectedEdge) {
        const { from, to } = this.selectedEdge;
        event.preventDefault();
        this.selectedEdge = null;
        this.commit(removeEdge(this.doc, from, to), null);
        return;
      }
      if (this.selected) {
        event.preventDefault();
        const text = nodeById(this.doc, this.selected)?.text ?? "";
        this.commit(removeNode(this.doc, this.selected), null);
        this.setMessage(this.t("editor.deletedNode", { text: text.slice(0, 40) }));
      }
    }
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.tree.messages, key, params);
  }
}

/** Public entry: enable editing now and return the handle. */
export function enableEditing(tree: Diagram, options: EditorOptions = {}): EditorHandle {
  return new Editor(tree, options);
}

/** Exposed for tests and for hosts that build their own panel. */
export { EditorPanel } from "./panel";
export { History } from "./history";
