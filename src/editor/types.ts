import type { Diagnostic, Format, GraphDoc, NodeId } from "../model/types";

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
