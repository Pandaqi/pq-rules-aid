/** Short, medium and full views: which steps are on screen, and how to get more. */
import type { NodeId } from "../../../model/types";
import { nodeById } from "../../../model/doc";
import { viewDoc } from "../../../model/brief";
import { closePanels, emit, type DiagramCore } from "../core";
import { draw } from "../present";
import { centerOn } from "../viewport";

/** Put the right part of the full tree on screen for the current settings. */
export function applyLevel(core: DiagramCore): void {
  // Editing always works on the whole tree.
  core.doc =
    core.modeRequest === "edit"
      ? core.fullDoc
      : viewDoc(core.fullDoc, core.settings.detail, core.expanded);
}

/**
 * Change the level and keep the reader's place. A walk carries on when its
 * steps are still visible, so "show the full tree" at a cut end just works.
 */
export function changeLevel(core: DiagramCore): void {
  core.expanded.clear();
  applyLevel(core);
  const visible = (id: NodeId): boolean => !!nodeById(core.doc, id);
  const walk = core.state.walk;
  core.detail.close();
  core.detailPinned = false;
  closePanels(core);
  core.search.setDoc(core.doc);
  if (core.modeRequest === "edit") return;
  if (walk && visible(walk.current) && walk.history.every(visible)) return;
  core.state.selected = null;
  core.state.path = [];
  core.state.walk = null;
  core.state.mode = "read";
  core.modeRequest = "read";
  core.walkBar.hide();
  core.toolbar?.setPlaying(false);
}

/** Open the steps behind one cut step, and leave the rest of the view alone. */
export function expandStep(core: DiagramCore, id: NodeId): void {
  if (!nodeById(core.doc, id)?.briefMore) return;
  core.expanded.add(id);
  applyLevel(core);
  if (core.doc === core.fullDoc) {
    core.settings.detail = "full";
    core.settingsPanel.setValues(core.settings);
  }
  core.detail.close();
  core.detailPinned = false;
  core.search.setDoc(core.doc);
  draw(core, false);
  centerOn(core, id, true);
  emit(core, "settings", { settings: { ...core.settings } });
}
