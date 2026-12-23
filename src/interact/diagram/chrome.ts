import type { GraphNode, NodeId } from "../../model/types";
import { nodeById, visibleOutgoing } from "../../model/doc";
import { formatDiagnostic } from "../../i18n/translate";
import { LOCALES } from "../../i18n/registry";
import { h } from "../dom";
import { createOutline } from "../ui/outline";
import { DetailCard } from "../ui/detail";
import { SettingsPanel } from "../ui/settings-panel";
import { Toolbar, type ToolbarAction } from "../ui/toolbar";
import { WalkBar } from "../ui/walk";
import { ShortcutSheet } from "../ui/help";
import { SearchPanel } from "../ui/search";
import { VoiceSpeaker } from "../voice";
import { edgeAriaLabel, nodeAriaLabel } from "../text";
import type { ViewSettings } from "../types";
import {
  applyHostLanguage,
  t,
  titleText,
  windowOf,
  type DiagramChrome,
  type DiagramCore,
  type DiagramState,
  type NodeElement,
} from "./core";

export interface ChromeHandlers {
  onToolbar(action: ToolbarAction): void;
  onCloseDetail(): void;
  onSelect(id: NodeId): void;
  onRule(rule: string, node: GraphNode): void;
  onStartHere(id: NodeId): void;
  onTrace(id: NodeId): void;
  onChoose(edgeId: string): void;
  onExpand(id: NodeId): void;
  onShowFull(): void;
  onBack(): void;
  onRestart(): void;
  onExit(): void;
  onSettingsChange(patch: Partial<ViewSettings>): void;
  onSettingsReset(): void;
  onSettingsClose(): void;
  onSearchPick(id: NodeId): void;
  onSearchClose(): void;
  onHelpClose(): void;
}

/**
 * Build every widget and return the chrome. The controller joins it with the
 * state object, so no field starts as an empty placeholder.
 */
export function buildChrome(
  core: DiagramState,
  handlers: ChromeHandlers,
): DiagramChrome {
  const document = core.document;
  core.element.replaceChildren();
  if (core.options.height) {
    core.element.style.setProperty("--pq-tree-height", core.options.height);
  }

  const status = h(document, "div", "pq-status pq-error");
  status.hidden = true;
  status.setAttribute("role", "alert");
  status.setAttribute("aria-live", "assertive");

  const diagnosticsBox = h(document, "div", "pq-diagnostics pq-error");
  diagnosticsBox.hidden = true;
  diagnosticsBox.setAttribute("role", "alert");

  const voice = new VoiceSpeaker(document.defaultView);
  voice.setLocale(core.settings.locale);
  voice.setEnabled(core.settings.voice);
  const toolbar = new Toolbar(document, core.messages, {
    walk: core.preset?.features?.walk === true,
    settings: core.settingsVisible,
    voice: voice.available,
    onAction: (action) => handlers.onToolbar(action),
  });
  toolbar.element.hidden = !core.toolbarVisible;

  const stage = h(document, "div", "pq-stage");
  const canvas = h(document, "div", "pq-canvas");
  canvas.dataset.pqCanvas = "";
  canvas.tabIndex = -1;
  const list = h(document, "div", "pq-list");
  list.inert = true;
  list.setAttribute("aria-hidden", "true");

  const detail = new DetailCard(document, core.messages, {
    onClose: () => handlers.onCloseDetail(),
    onCopyLink: core.options.linkForNode
      ? (id) => copyStepLink(core, id)
      : undefined,
    onSelect: (id) => {
      handlers.onSelect(id);
    },
    onRule: (rule, node) => handlers.onRule(rule, node),
    onStartHere: (id) => handlers.onStartHere(id),
    onTrace: (id) => handlers.onTrace(id),
    onExpand: (id) => handlers.onExpand(id),
  });
  const walkBar = new WalkBar(document, core.messages, {
    onChoose: (edgeId) => handlers.onChoose(edgeId),
    onBack: () => handlers.onBack(),
    onRestart: () => handlers.onRestart(),
    onExit: () => handlers.onExit(),
    onShowFull: () => handlers.onShowFull(),
  });
  const settingsPanel = new SettingsPanel(
    document,
    core.messages,
    core.settings,
    localeOptions(core),
    {
      onChange: (patch) => handlers.onSettingsChange(patch),
      onReset: () => handlers.onSettingsReset(),
      onClose: () => handlers.onSettingsClose(),
    },
  );

  const search = new SearchPanel(document, core.messages, core.doc, {
    onPick: (id) => handlers.onSearchPick(id),
    onClose: () => handlers.onSearchClose(),
  });
  const help = new ShortcutSheet(document, core.messages, {
    onClose: () => handlers.onHelpClose(),
  });

  const live = h(document, "p", "pq-live");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  live.setAttribute("aria-label", t(core, "a11y.live"));

  stage.append(
    canvas,
    list,
    detail.element,
    settingsPanel.element,
    search.element,
    help.element,
  );
  const briefBar = h(document, "div", "pq-brief-bar");
  briefBar.hidden = true;
  briefBar.addEventListener(
    "click",
    (event) => {
      if ((event.target as Element).closest("[data-brief-full]")) handlers.onShowFull();
    },
    { signal: core.abort.signal },
  );

  core.element.append(
    toolbar.element,
    diagnosticsBox,
    status,
    stage,
    briefBar,
    live,
    walkBar.element,
  );
  applyHostLanguage(core);
  return {
    stage,
    canvas,
    list,
    live,
    status,
    diagnosticsBox,
    toolbar,
    settingsPanel,
    detail,
    walkBar,
    briefBar,
    search,
    help,
    voice,
  };
}

function localeOptions(core: DiagramState): string[] {
  const values = new Set<string>([
    ...LOCALES,
    ...(core.options.locales ?? []),
    core.settings.locale,
  ]);
  return [...values];
}

export function showEmpty(core: DiagramCore): void {
  if (core.empty) return;
  const document = core.document;
  const empty = h(document, "div", "pq-empty-state");
  empty.append(
    h(document, "h2", "", t(core, "empty.title")),
    h(document, "p", "", t(core, "empty.body")),
  );
  empty.classList.add("pq-empty");
  core.canvas.append(empty);
  core.empty = empty;
  core.list.replaceChildren();
}

export function clearEmpty(core: DiagramCore): void {
  core.empty?.remove();
  core.empty = undefined;
}

export function syncOutline(core: DiagramCore): void {
  core.list.replaceChildren();
  if (!core.doc.nodes.length) {
    core.outline = undefined;
    return;
  }
  core.outline = createOutline(core.document, core.doc, core.messages, (id) => {
    core.hooks.selectNode(id);
  });
  core.list.append(core.outline);
}

export function renderDiagnostics(core: DiagramCore): void {
  const errors = core.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  core.diagnosticsBox.replaceChildren();
  if (!errors.length || core.silentErrors) {
    core.diagnosticsBox.hidden = true;
    return;
  }
  core.diagnosticsBox.hidden = false;
  core.diagnosticsBox.append(
    h(core.document, "p", "pq-diagnostics-title", t(core, "diagnostics.title")),
    h(core.document, "p", "", t(core, "error.parse", { count: errors.length })),
  );
  const list = h(core.document, "ul", "pq-diagnostics-list");
  for (const error of errors.slice(0, 3)) {
    list.append(
      h(
        core.document,
        "li",
        "",
        `${error.line}:${error.column} ${formatDiagnostic(error, core.messages)}`,
      ),
    );
  }
  if (errors.length > 3) {
    list.append(
      h(
        core.document,
        "li",
        "pq-muted",
        t(core, "diagnostics.more", { count: errors.length - 3 }),
      ),
    );
  }
  core.diagnosticsBox.append(list);
}

export function updateSvgA11y(core: DiagramCore): void {
  if (!core.svg) return;
  const title = titleText(core);
  const treeLabel = title
    ? t(core, "a11y.tree", { title, count: core.doc.nodes.length })
    : "";
  if (treeLabel) core.svg.setAttribute("aria-label", treeLabel);
  else core.svg.removeAttribute("aria-label");
  const titleElement = core.svg.querySelector("title");
  if (titleElement) titleElement.textContent = title;
  for (const element of core.svg.querySelectorAll<NodeElement>(".pq-node")) {
    const id = element.dataset.nodeId;
    const node = id ? nodeById(core.doc, id) : undefined;
    if (!node) continue;
    const label = nodeAriaLabel(
      core.messages,
      node,
      visibleOutgoing(core.doc, node.id).length,
    );
    if (label) element.setAttribute("aria-label", label);
  }
  for (const element of core.svg.querySelectorAll<SVGGElement>(".pq-edge-label")) {
    const id = element.dataset.edgeLabelTo;
    const node = id ? nodeById(core.doc, id) : undefined;
    if (!node) continue;
    const text = element.querySelector(".pq-edge-label-text")?.textContent ?? "";
    const label = edgeAriaLabel(core.messages, node, text);
    if (label) element.setAttribute("aria-label", label);
  }
}

/** Fill the empty state again when its table arrives. */
export function syncEmptyText(core: DiagramCore): void {
  if (!core.empty) return;
  const title = core.empty.querySelector("h2");
  const body = core.empty.querySelector("p");
  if (title) title.textContent = t(core, "empty.title");
  if (body) body.textContent = t(core, "empty.body");
}

export function showError(core: DiagramCore, message: string): void {
  core.status.className = "pq-status pq-error";
  core.status.textContent = message;
  core.status.hidden = false;
}

/** A non-error note, with an optional action button (the share link uses it). */
export function showNotice(
  core: DiagramCore,
  message: string,
  action?: { label: string; onClick: () => void },
): void {
  core.status.className = "pq-status pq-notice";
  core.status.replaceChildren(core.document.createTextNode(message));
  if (action) {
    const button = h(core.document, "button", "pq-button pq-button--small", action.label);
    button.type = "button";
    button.addEventListener("click", action.onClick, { signal: core.abort.signal });
    core.status.append(button);
  }
  core.status.hidden = false;
}

/** Copy the host's step URL. The detail card shows the result. */
export async function copyStepLink(core: DiagramState, id: string): Promise<boolean> {
  const url = core.options.linkForNode?.(id);
  if (!url) return false;
  try {
    const clipboard = windowOf(core).navigator?.clipboard;
    if (!clipboard || typeof clipboard.writeText !== "function") return false;
    await clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

export function clearError(core: DiagramCore): void {
  core.status.textContent = "";
  core.status.hidden = true;
}

export function announce(core: DiagramCore, text: string): void {
  core.live.textContent = "";
  windowOf(core).requestAnimationFrame(() => {
    core.live.textContent = text;
  });
}

/** The line under a short view: it says so, and offers the rest. */
export function syncBriefBar(core: DiagramCore): void {
  const bar = core.briefBar;
  const cut = core.doc.nodes.length < core.fullDoc.nodes.length;
  bar.hidden = !cut || core.state.mode !== "read";
  if (bar.hidden) return;
  const button = h(core.document, "button", "pq-button pq-button--primary", t(core, "brief.showFull"));
  button.type = "button";
  button.dataset.briefFull = "";
  const hidden = core.fullDoc.nodes.length - core.doc.nodes.length;
  const count = h(core.document, "span", "pq-brief-count", `+${hidden}`);
  bar.replaceChildren(count, h(core.document, "span", "pq-brief-text", t(core, "brief.hint")), button);
}
