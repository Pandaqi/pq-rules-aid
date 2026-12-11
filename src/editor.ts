/**
 * Editor add-on entry point. It imports the core and is never imported by it.
 *
 * The editor (inline editing, undo, share links, persistence) is milestone M6.
 * This entry exists so the build, the package exports and the island rules are
 * proven before that work starts.
 */
export const EDITOR_MILESTONE = "M6";

export interface EditorOptions {
  /** Host element that contains the tree. */
  element: HTMLElement;
}

export function createEditor(_options: EditorOptions): never {
  throw new Error("@pandaqi/pq-gametrees: the editor arrives in milestone M6.");
}
