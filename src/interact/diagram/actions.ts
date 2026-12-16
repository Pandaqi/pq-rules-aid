import type { NodeId } from "../../model/types";
import { nodeById } from "../../model/doc";
import { h } from "../dom";
import { plainText } from "../text";
import type { ToolbarAction } from "../ui/toolbar";
import {
  closePanels,
  getRule as ruleFor,
  nextDirection,
  windowOf,
  type DiagramCore,
  type ToolbarButtonHandle,
  type ToolbarButtonSpec,
} from "./core";
import { setSettings } from "./settings/update";
import { afterResize, renderState, setView } from "./present";
import { fit, zoomBy } from "./viewport";
import { openDetail } from "./selection";
import { play, speakWalk, stop } from "./walk";
import { print } from "./export";

export function setMode(core: DiagramCore, mode: "read" | "walk" | "edit"): void {
  if (mode === "edit") {
    core.explicitSettings.add("detail");
    core.settings.detail = "full";
    core.doc = core.fullDoc;
    core.settingsPanel.setValues(core.settings);
    closePanels(core);
    core.search.setDoc(core.doc);
  }
  if (mode === "walk") {
    core.modeRequest = "walk";
    play(core);
    return;
  }
  core.modeRequest = mode;
  if (core.state.mode === "walk") {
    core.state.mode = "read";
    core.state.walk = null;
    core.walkBar.hide();
    core.toolbar?.setPlaying(false);
  }
  core.state.mode = mode;
  core.voice.stop();
  core.detailPinned = false;
  core.detail.close();
  core.stage.classList.remove("has-detail");
  core.walkBar.hide();
  renderState(core);
}

export function addToolbarButton(
  core: DiagramCore,
  spec: ToolbarButtonSpec,
): ToolbarButtonHandle | undefined {
  if (!core.toolbar || core.destroyed) return undefined;
  const button = h(core.document, "button", "pq-button pq-button--extra", spec.label);
  button.type = "button";
  button.dataset.action = spec.id;
  button.setAttribute("aria-label", spec.label);
  button.title = spec.label;
  button.addEventListener("click", () => spec.onClick(), { signal: core.abort.signal });
  const group =
    core.toolbar.element.querySelector(".pq-toolbar-group:last-of-type") ??
    core.toolbar.element;
  group.append(button);
  return {
    remove: () => button.remove(),
    setLabel: (label: string) => {
      button.textContent = label;
      button.setAttribute("aria-label", label);
      button.title = label;
    },
  };
}

export function setSettingsOpen(core: DiagramCore, open: boolean): void {
  if (open) {
    setSearchOpen(core, false);
    setHelpOpen(core, false);
  }
  core.state.settingsOpen = open;
  core.settingsPanel.element.toggleAttribute("hidden", !open);
  if (open) core.settingsPanel.open();
  else core.settingsPanel.close();
  core.toolbar?.setSettingsOpen(open);
  if (open) {
    windowOf(core).requestAnimationFrame(() => {
      core.settingsPanel.element.querySelector<HTMLElement>("select")?.focus();
    });
  } else {
    core.toolbar?.element
      .querySelector<HTMLButtonElement>('[data-action="settings"]')
      ?.focus();
  }
}

export function setSearchOpen(core: DiagramCore, open: boolean): void {
  if (core.state.searchOpen === open) return;
  const hadFocus = core.search.element.contains(core.document.activeElement);
  if (open) {
    setSettingsOpen(core, false);
    setHelpOpen(core, false);
  }
  core.state.searchOpen = open;
  if (open) core.search.open();
  else core.search.close();
  core.toolbar?.setSearchOpen(open);
  if (!open && hadFocus) focusToolbarButton(core, "search");
}

export function setHelpOpen(core: DiagramCore, open: boolean): void {
  if (core.state.helpOpen === open) return;
  const hadFocus = core.help.element.contains(core.document.activeElement);
  if (open) {
    setSettingsOpen(core, false);
    setSearchOpen(core, false);
  }
  core.state.helpOpen = open;
  if (open) core.help.open();
  else core.help.close();
  core.toolbar?.setHelpOpen(open);
  if (!open && hadFocus) focusToolbarButton(core, "help");
}

function focusToolbarButton(core: DiagramCore, action: string): void {
  core.toolbar?.element
    .querySelector<HTMLButtonElement>(`[data-action="${action}"]`)
    ?.focus();
}

export function onToolbarAction(core: DiagramCore, action: ToolbarAction): void {
  switch (action) {
    case "search":
      setSearchOpen(core, !core.state.searchOpen);
      break;
    case "help":
      setHelpOpen(core, !core.state.helpOpen);
      break;
    case "view-tree":
      setView(core, "tree");
      break;
    case "view-list":
      setView(core, "list");
      break;
    case "fit":
      fit(core, { minScale: 0.2 });
      break;
    case "zoom-in":
      zoomBy(core, 1.25);
      break;
    case "zoom-out":
      zoomBy(core, 0.8);
      break;
    case "rotate":
      rotate(core);
      break;
    case "fullscreen":
      toggleFullscreen(core);
      break;
    case "settings":
      setSettingsOpen(core, !core.state.settingsOpen);
      break;
    case "voice": {
      const enabled = !core.settings.voice;
      setSettings(core, { voice: enabled });
      if (enabled) {
        if (core.state.mode === "walk") speakWalk(core);
        else {
          const node = core.state.selected
            ? nodeById(core.doc, core.state.selected)
            : undefined;
          if (node) core.voice.speak(plainText(node.text) || node.id);
        }
      }
      break;
    }
    case "play":
      if (core.state.mode === "walk") stop(core);
      else play(core);
      break;
    case "stop":
      stop(core);
      break;
    case "print":
      print(core);
      break;
  }
}

export function rotate(core: DiagramCore): void {
  setSettings(core, { direction: nextDirection(core.state.direction) });
}

export function toggleFullscreen(core: DiagramCore): void {
  core.fullscreen = !core.fullscreen;
  core.element.classList.toggle("pq-fullscreen", core.fullscreen);
  core.element.toggleAttribute("data-fullscreen", core.fullscreen);
  core.toolbar?.setFullscreen(core.fullscreen);
  if (core.fullscreen) {
    core.canvas.focus?.({ preventScroll: true });
    windowOf(core).requestAnimationFrame(() => fit(core, { minScale: 0.2 }));
  } else {
    fit(core, { minScale: 0.2 });
  }
}

export function setToolbarVisible(core: DiagramCore, visible: boolean): void {
  core.toolbarVisible = visible;
  if (core.toolbar) core.toolbar.element.hidden = !visible;
}

export function setSettingsVisible(core: DiagramCore, visible: boolean): void {
  core.settingsVisible = visible;
  core.toolbar?.setSettingsVisible(visible);
  if (!visible) setSettingsOpen(core, false);
}

export function setHeight(core: DiagramCore, height?: string): void {
  if (height) core.element.style.setProperty("--pq-tree-height", height);
  else core.element.style.removeProperty("--pq-tree-height");
  afterResize(core);
}

export function bindRule(core: DiagramCore, id: NodeId, rule: string): void {
  core.ruleBindings.set(id, rule);
  if (core.state.selected === id) {
    const node = nodeById(core.doc, id);
    if (node) openDetail(core, node, core.detailPinned);
  }
}

export function getRule(core: DiagramCore, id: NodeId): string | undefined {
  return ruleFor(core, id);
}

export function highlightRule(core: DiagramCore, rule: string, duration = 2000): NodeId[] {
  const ids = core.doc.nodes
    .filter((node) => getRule(core, node.id) === rule)
    .map((node) => node.id);
  highlightNodes(core, ids, duration);
  return ids;
}

export function highlightNodes(core: DiagramCore, ids: NodeId[], duration = 2000): void {
  if (core.ruleTimer) windowOf(core).clearTimeout(core.ruleTimer);
  const wanted = new Set(ids);
  const nodes = [...(core.svg?.querySelectorAll<SVGGElement>(".pq-node") ?? [])];
  for (const element of nodes) element.classList.remove("is-rulebook-active");
  // Force a style flush so a repeat click restarts the flash.
  void core.svg?.getBoundingClientRect();
  for (const element of nodes) {
    if (wanted.has(element.dataset.nodeId ?? "")) {
      element.classList.add("is-rulebook-active");
    }
  }
  core.ruleTimer = windowOf(core).setTimeout(() => {
    for (const element of core.svg?.querySelectorAll<SVGGElement>(".pq-node") ?? []) {
      element.classList.remove("is-rulebook-active");
    }
  }, duration);
}

