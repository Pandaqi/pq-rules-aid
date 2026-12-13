import type { Diagnostic, Format, GraphDoc, NodeId } from "../model/types";
import type { EdgePatch, NodePatch } from "../model/ops";
import {
  addEdge,
  addNode,
  moveNode,
  removeEdge,
  resizeNode,
  setDocFormat,
  updateEdge,
  updateNode,
} from "../model/ops";
import { nodeById } from "../model/doc";
import { parse, stringifyChecked } from "../parser";
import { History } from "./history";
import { formatOf } from "./draft";

/** A parsed document after one edit, ready for the tree and the panel. */
export interface DocumentChange {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
  text: string;
  format: Format;
  /** The checked serializer had to fall back to the outline format. */
  note?: "format-fallback";
}

export interface PatchOutcome {
  change?: DocumentChange;
  error?: "invalid" | "empty";
}

export interface LinkOutcome {
  change?: DocumentChange;
  error?: "already-connected";
}

/**
 * The editing document: text, parsed graph, diagnostics, format and undo
 * history. It has no DOM and no panel; the editor applies its changes.
 */
export class EditorStore {
  text: string;
  doc: GraphDoc;
  diagnostics: Diagnostic[];
  format: Format;
  selected: NodeId | null = null;
  selectedEdge: { from: NodeId; to: NodeId } | null = null;

  private readonly history = new History<GraphDoc>(50);
  private readonly filename?: string;

  constructor(
    text: string,
    doc: GraphDoc,
    diagnostics: Diagnostic[],
    format: Format,
    filename?: string,
  ) {
    this.text = text;
    this.doc = doc;
    this.diagnostics = diagnostics;
    this.format = format;
    this.filename = filename;
  }

  reset(): void {
    this.history.reset();
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }

  get canRedo(): boolean {
    return this.history.canRedo;
  }

  get canResetLayout(): boolean {
    return this.doc.nodes.some((node) => !!node.pos || !!node.size);
  }

  /** Record the current document, then rebuild from `next`. */
  commit(next: GraphDoc, select?: NodeId | null): DocumentChange | undefined {
    if (next === this.doc) return undefined;
    this.history.push(this.doc);
    return this.load(next, select);
  }

  /** Rebuild the text, graph and diagnostics from a document. */
  load(next: GraphDoc, select?: NodeId | null): DocumentChange {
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
    let note: DocumentChange["note"];
    if (checked.diagnostics.some((diagnostic) => diagnostic.code === "W_FORMAT_FALLBACK")) {
      format = "outline";
      note = "format-fallback";
    }
    const text = checked.text;
    const result = parse(text, { format, filename: this.filename });
    this.format = format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    return { doc: this.doc, diagnostics: this.diagnostics, text, format, note };
  }

  undo(): DocumentChange | undefined {
    const previous = this.history.undo(this.doc);
    if (!previous) return undefined;
    return this.load(previous);
  }

  redo(): DocumentChange | undefined {
    const next = this.history.redo(this.doc);
    if (!next) return undefined;
    return this.load(next);
  }

  patchNode(id: NodeId, patch: NodePatch): PatchOutcome {
    const current = nodeById(this.doc, id);
    if (!current) return {};
    if (
      Object.keys(patch).every((key) => key === "text") &&
      patch.text !== undefined &&
      patch.text.trim() === current.text
    ) {
      return {};
    }
    const next = updateNode(this.doc, id, patch);
    if (next === this.doc) return { error: "invalid" };
    if (patch.text !== undefined && !patch.text.trim()) return { error: "empty" };
    return { change: this.commit(next, id) };
  }

  patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): DocumentChange | undefined {
    return this.commit(updateEdge(this.doc, from, to, patch), this.selected);
  }

  retarget(from: NodeId, to: NodeId, target: NodeId): LinkOutcome {
    if (target === from || target === to) return {};
    const edge = this.doc.edges.find((candidate) => candidate.from === from && candidate.to === to);
    if (!edge) return {};
    const removed = removeEdge(this.doc, from, to);
    const added = addEdge(removed, from, target, edge.label);
    if (!added.added) return { error: "already-connected" };
    const next = updateEdge(added.doc, from, target, {
      icon: edge.icon ?? null,
      style: edge.style ?? null,
      dash: edge.dash ?? null,
      arrow: edge.arrow ?? null,
      width: edge.width ?? null,
      ports: edge.ports ?? null,
      labelPos: edge.labelPos ?? null,
    });
    return { change: this.commit(next, from) };
  }

  addLink(from: NodeId, to: NodeId): LinkOutcome {
    const added = addEdge(this.doc, from, to);
    if (!added.added) return { error: "already-connected" };
    return { change: this.commit(added.doc, to) };
  }

  addChild(parentId: NodeId, text: string): { change?: DocumentChange; id: NodeId } {
    const result = addNode(this.doc, { parentId, text });
    return { change: this.commit(result.doc, result.id), id: result.id };
  }

  addFirstStep(text: string): { change?: DocumentChange; id: NodeId } {
    const result = addNode(this.doc, { text });
    return { change: this.commit(result.doc, result.id), id: result.id };
  }

  setFormat(format: Format): { change?: DocumentChange; error?: "format-fallback" } {
    if (format === this.format) return {};
    const checked = stringifyChecked(this.doc, { format });
    if (checked.diagnostics.some((diagnostic) => diagnostic.code === "W_FORMAT_FALLBACK")) {
      return { error: "format-fallback" };
    }
    this.history.push(this.doc);
    this.format = format;
    this.doc = setDocFormat(this.doc, format);
    return { change: this.load(this.doc) };
  }

  loadText(text: string, filename?: string): DocumentChange {
    this.history.push(this.doc);
    const format = formatOf(text, undefined, filename);
    const result = parse(text, { format, filename });
    this.format = result.doc.format ?? format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    this.selected = null;
    this.selectedEdge = null;
    return { doc: this.doc, diagnostics: this.diagnostics, text, format: this.format };
  }

  restore(text: string): DocumentChange {
    this.history.push(this.doc);
    const result = parse(text, { format: this.format, filename: this.filename });
    this.format = result.doc.format ?? this.format;
    this.doc = result.doc;
    this.diagnostics = result.diagnostics;
    this.text = text;
    return { doc: this.doc, diagnostics: this.diagnostics, text, format: this.format };
  }

  resetLayout(): DocumentChange | undefined {
    let next = this.doc;
    for (const node of this.doc.nodes) {
      if (node.pos) next = moveNode(next, node.id, null);
      if (node.size) next = resizeNode(next, node.id, null);
    }
    if (next === this.doc) return undefined;
    return this.commit(next, this.selected);
  }
}
