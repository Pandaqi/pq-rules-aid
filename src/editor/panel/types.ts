import type { Diagnostic, Format, GraphDoc, NodeId } from "../../model/types";
import type { EdgePatch, NodePatch } from "../../model/ops";

export interface EditorPanelState {
  doc: GraphDoc;
  selected: NodeId | null;
  edge: { from: NodeId; to: NodeId } | null;
  connectFrom: NodeId | null;
  format: Format;
  canUndo: boolean;
  canRedo: boolean;
  canResetLayout: boolean;
  savedAt: string | null;
  src: boolean;
  shared: boolean;
  diagnostics: Diagnostic[];
  draft: string | null;
  message: string | null;
}

export interface EditorPanelActions {
  close(): void;
  undo(): void;
  redo(): void;
  addChild(id: NodeId): void;
  connect(id: NodeId | null): void;
  removeNode(id: NodeId): void;
  setStart(id: NodeId): void;
  setFormat(format: Format): void;
  patchNode(id: NodeId, patch: NodePatch): void;
  patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): void;
  retarget(from: NodeId, to: NodeId, next: NodeId): void;
  removeEdge(from: NodeId, to: NodeId): void;
  addLink(from: NodeId, to: NodeId): void;
  resetNode(id: NodeId): void;
  resetLayout(): void;
  select(id: NodeId | null): void;
  download(): void;
  copy(): void;
  share(): void;
  loadFile(): void;
  print(): void;
  svg(): void;
  png(): void;
  restoreDraft(): void;
  discardDraft(): void;
  addFirstStep(): void;
}
