/**
 * Editor add-on entry point. It imports the core and the parser, and the core
 * never imports it. Pages that only show a tree do not load this module.
 */
export { Editor, enableEditing, EditorPanel, History } from "../editor/editor";
export type { EditorHandle, EditorOptions, EditorState } from "../editor/editor";
export {
  addEdge,
  addNode,
  moveNode,
  readableId,
  removeEdge,
  removeNode,
  resizeNode,
  setDocFormat,
  setMeta,
  setStart,
  uniqueNodeId,
  updateEdge,
  updateNode,
} from "../model/ops";
export type { AddNodeInput, EdgePatch, NodePatch } from "../model/ops";
export {
  SHARE_HASH_KEY,
  SHARE_MAX_LENGTH,
  decodeShare,
  encodeShare,
  hashHasShare,
  hashText,
  readShare,
} from "../core/share";
