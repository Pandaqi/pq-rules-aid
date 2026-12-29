import type { Diagnostic, GraphDoc } from "../../model/types";
import { emptyDoc } from "../../model/types";
import { clearError } from "./chrome";
import { emit, windowOf, type DiagramCore } from "./core";
import { applyDoc } from "./present";
import {
  applyDocMeta,
  applySettingsAttributes,
  maybeLoadPersisted,
  settingsKey,
} from "./settings";
import { undress } from "../../theme/wear";
import { play } from "./walk";
import { applyLevel } from "./settings/levels";
import { openStep } from "./selection";
import { holdView } from "./viewport";

/** Replace the whole document, then rebuild the view around its start node. */
export function setDoc(
  core: DiagramCore,
  doc: GraphDoc,
  diagnostics: Diagnostic[] = [],
  keepView = false,
): void {
  if (core.destroyed) return;
  const restoreView = keepView ? holdView(core) : undefined;
  const mode = core.modeRequest;
  clearError(core);
  core.fullDoc = doc;
  core.doc = doc;
  core.diagnostics = [...diagnostics];
  const errors = core.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  if (core.silentErrors && errors.length) {
    console.error("[pq-rules-aid]", ...errors);
  }
  core.state.walk = null;
  core.state.selected = null;
  core.state.path = [];
  core.voice.stop();
  core.detailPinned = false;
  core.detail.close();
  core.walkBar.hide();
  core.walkStartId = undefined;
  core.settingsKey = settingsKey(core);
  maybeLoadPersisted(core);
  applyDocMeta(core);
  core.expanded.clear();
  applyLevel(core);
  applySettingsAttributes(core);
  applyDoc(core, false, mode);
  restoreView?.();
  if (!core.initialStepDone && core.initialStep && core.fullDoc.nodes.length) {
    core.initialStepDone = true;
    openStep(core, core.initialStep);
  }
  if (mode === "walk" && core.preset?.features?.walk && core.doc.nodes.length) {
    play(core);
  }
  const current = core.diagnostics;
  emit(core, "change", { doc: core.fullDoc, diagnostics: [...current] });
  const EventConstructor =
    core.element.ownerDocument?.defaultView?.CustomEvent ?? CustomEvent;
  core.element.dispatchEvent(
    new EventConstructor("pq:doc", {
      detail: { doc: core.fullDoc, diagnostics: [...current] },
    }),
  );
}

export function destroyDiagram(core: DiagramCore): void {
  if (core.destroyed) return;
  core.destroyed = true;
  core.messagesUnsubscribe?.();
  core.abort.abort();
  core.observer?.disconnect();
  core.canvasObserver?.disconnect();
  if (core.windowResize) windowOf(core).removeEventListener("resize", core.windowResize);
  if (core.motionQuery && core.motionListener) {
    core.motionQuery.removeEventListener("change", core.motionListener);
  }
  if (core.introTimer) windowOf(core).clearTimeout(core.introTimer);
  if (core.smoothTimer) windowOf(core).clearTimeout(core.smoothTimer);
  if (core.ruleTimer) windowOf(core).clearTimeout(core.ruleTimer);
  core.voice.destroy();
  core.toolbar = undefined;
  core.settingsPanel.close();
  core.detail.close();
  core.search.close();
  core.help.close();
  core.walkBar.hide();
  core.svg?.remove();
  core.svg = undefined;
  core.viewport = undefined;
  core.element.replaceChildren();
  core.element.classList.remove("pq-tree", "pq-tree--host", "pq-fullscreen", "pq-printing");
  undress(core.element);
  core.element.removeAttribute("data-theme");
  core.element.removeAttribute("data-direction");
  core.element.removeAttribute("data-start");
  core.element.removeAttribute("data-mode");
  core.element.removeAttribute("data-view");
  core.element.removeAttribute("data-motion");
  core.element.removeAttribute("data-narrow");
  core.element.removeAttribute("aria-busy");
  core.doc = emptyDoc();
  core.diagnostics = [];
}
