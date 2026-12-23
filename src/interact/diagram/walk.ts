import type { GraphNode, NodeId } from "../../model/types";
import { getStart, nodeById, visibleOutgoing } from "../../model/doc";
import { choiceLabel, plainText } from "../text";
import { t, emit, hasWalk, nodeElement, shortestPath, type DiagramCore } from "./core";
import { announce } from "./chrome";
import { centerOn } from "./viewport";
import { renderState, syncView } from "./present";

export function play(core: DiagramCore, from?: NodeId): void {
  if (!hasWalk(core) || !core.doc.nodes.length) return;
  const startId = getStart(core.doc)?.id;
  const start = from && nodeById(core.doc, from) ? from : startId;
  if (!start) return;
  core.walkStartId = start;
  core.detailPinned = false;
  core.detail.close();
  core.state.mode = "walk";
  core.state.view = "tree";
  core.state.walk = { current: start, history: [] };
  core.state.selected = start;
  core.state.path = [start];
  syncView(core);
  renderWalk(core);
  renderState(core);
  core.walkBar.element.hidden = false;
  centerOn(core, start, true);
  announce(
    core,
    t(core, "walk.announce", {
      text: plainText(nodeById(core.doc, start)?.text ?? ""),
    }),
  );
  core.toolbar?.setPlaying(true);
  emit(core, "walkstep", { node: nodeById(core.doc, start)!, path: [start] });
}

export function stop(core: DiagramCore): void {
  if (core.state.mode !== "walk") return;
  const current = core.state.walk?.current;
  core.state.mode = "read";
  core.state.walk = null;
  core.voice.stop();
  core.walkBar.hide();
  core.toolbar?.setPlaying(false);
  if (current) {
    core.state.selected = current;
    core.state.path = shortestPath(core.doc, getStart(core.doc)?.id, current);
    const target = nodeElement(core, current);
    if (target) {
      target.focus({ preventScroll: true });
      centerOn(core, current);
    }
  } else {
    core.state.path = [];
  }
  renderState(core);
}

export function renderWalk(core: DiagramCore): void {
  const walk = core.state.walk;
  if (core.state.mode !== "walk" || !walk) {
    core.walkBar.hide();
    return;
  }
  const node = nodeById(core.doc, walk.current);
  if (!node) {
    core.walkBar.hide();
    return;
  }
  core.walkBar.show(node, core.doc, walk.history.length);
  core.walkBar.element.hidden = false;
  speakWalk(core);
}

/** One short sentence: the current step, its note, then the choices. */
export function walkSpeech(core: DiagramCore, node: GraphNode): string {
  const parts = [plainText(node.text) || node.id];
  if (node.note?.trim()) parts.push(plainText(node.note));
  const edges = visibleOutgoing(core.doc, node.id).filter((edge) => !!nodeById(core.doc, edge.to));
  if (!edges.length) {
    parts.push(t(core, node.briefMore ? "brief.hint" : "walk.end"));
    return parts.join(" ");
  }
  const separator = t(core, "voice.separator") || ", ";
  const choices = edges.map((edge) =>
    choiceLabel(core.messages, edge, nodeById(core.doc, edge.to), edges.length),
  );
  parts.push(t(core, "voice.choices", { choices: choices.join(separator) }));
  return parts.join(" ");
}

export function speakWalk(core: DiagramCore): void {
  const walk = core.state.walk;
  if (!walk) return;
  const node = nodeById(core.doc, walk.current);
  if (node) core.voice.speak(walkSpeech(core, node));
}

export function walkStep(core: DiagramCore, edgeId: string): void {
  const walk = core.state.walk;
  if (!walk || core.state.mode !== "walk") return;
  const edge = visibleOutgoing(core.doc, walk.current).find(
    (candidate) => candidate.id === edgeId,
  );
  if (!edge) return;
  const target = nodeById(core.doc, edge.to);
  if (!target) return;
  walk.history.push(walk.current);
  walk.current = target.id;
  core.state.path.push(target.id);
  core.state.selected = target.id;
  core.detail.close();
  core.detailPinned = false;
  renderWalk(core);
  renderState(core);
  centerOn(core, target.id, true);
  announce(
    core,
    t(core, "walk.announce", { text: plainText(target.text) || target.id }),
  );
  emit(core, "walkstep", { node: target, edge, path: [...core.state.path] });
  if (!target.briefMore && !visibleOutgoing(core.doc, target.id).length) {
    announce(
      core,
      t(core, "walk.finished", { text: plainText(target.text) || target.id }),
    );
    emit(core, "walkend", { node: target, path: [...core.state.path] });
  }
}

export function walkBack(core: DiagramCore): void {
  const walk = core.state.walk;
  if (!walk || !walk.history.length) return;
  const previous = walk.history.pop()!;
  walk.current = previous;
  core.state.path.pop();
  core.state.selected = previous;
  core.detail.close();
  core.detailPinned = false;
  renderWalk(core);
  renderState(core);
  centerOn(core, previous, true);
  const node = nodeById(core.doc, previous);
  if (node) {
    announce(core, t(core, "walk.announce", { text: plainText(node.text) || node.id }));
  }
}

export function walkRestart(core: DiagramCore): void {
  const walk = core.state.walk;
  if (!walk) return;
  const start = core.walkStartId ?? getStart(core.doc)?.id;
  if (!start) return;
  walk.current = start;
  walk.history = [];
  core.state.selected = start;
  core.state.path = [start];
  renderWalk(core);
  renderState(core);
  centerOn(core, start, true);
  const node = nodeById(core.doc, start);
  if (node) {
    announce(core, t(core, "walk.announce", { text: plainText(node.text) || node.id }));
  }
}
