import { getStart, visibleOutgoing } from "../../model/doc";
import { LAYOUT_DEFAULTS, layout as runLayout } from "../../layout";
import type { LayoutOptions, TextStyle } from "../../layout/contract";
import { render as renderSvg } from "../../render";
import type { Mode, ViewKind } from "../types";
import { escapeSelector } from "../dom";
import { applySettingsAttributes, settingsKey } from "./settings";
import {
  closePanels,
  definedValues,
  emit,
  FIT_MIN,
  nodeElement,
  titleText,
  updateHostLabel,
  windowOf,
  ZOOM_MIN,
  type DiagramCore,
  type NodeElement,
} from "./core";
import {
  clearEmpty,
  renderDiagnostics,
  showEmpty,
  syncOutline,
  updateSvgA11y,
} from "./chrome";
import { applyViewport, centerOn, fit, syncSvgSize } from "./viewport";

/** Replace the visible document and put the reader back at the start. */
export function applyDoc(core: DiagramCore, withEvent: boolean, mode: Mode = "read"): void {
  core.settingsKey = settingsKey(core);
  core.state.selected = null;
  core.state.path = [];
  core.state.walk = null;
  core.state.mode = mode;
  core.state.userZoomed = false;
  core.state.zoom = 1;
  core.state.pan = { x: 0, y: 0 };
  core.voice.stop();
  core.detail.close();
  core.walkBar.hide();
  core.toolbar?.setPlaying(false);
  closePanels(core);
  core.element.setAttribute("data-start", getStart(core.doc)?.id ?? "");
  if (!getStart(core.doc)) core.element.removeAttribute("data-start");
  core.title = undefined;
  updateHostLabel(core);
  core.search.setDoc(core.doc);
  draw(core, true);
  if (withEvent) emit(core, "change", { doc: core.doc, diagnostics: core.diagnostics });
}

export function layoutOptions(core: DiagramCore): {
  options: LayoutOptions;
  radius: number;
  signature: string;
  style: TextStyle;
} {
  const computed = core.document.defaultView?.getComputedStyle(core.element);
  const text = (name: string): string => computed?.getPropertyValue(name).trim() ?? "";
  const number = (name: string, fallback: number): number => {
    const value = parseFloat(text(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const length = (raw: string, fontSize: number): number | undefined => {
    const value = parseFloat(raw);
    if (!Number.isFinite(value)) return undefined;
    if (raw.trim().endsWith("rem")) return value * 16;
    if (raw.trim().endsWith("em")) return value * fontSize;
    return value;
  };
  const fontFamily =
    text("--pq-tree-font") || computed?.fontFamily || LAYOUT_DEFAULTS.fontFamily;
  const fontSize = number("--pq-tree-font-size", LAYOUT_DEFAULTS.fontSize);
  const fontWeight = number("--pq-tree-font-weight", LAYOUT_DEFAULTS.fontWeight);
  const lineToken = parseFloat(text("--pq-tree-line-height"));
  const lineHeight =
    Number.isFinite(lineToken) && lineToken > 0 ? lineToken : LAYOUT_DEFAULTS.lineHeight;
  const radius = length(text("--pq-tree-radius"), fontSize) ?? 8;

  const base: LayoutOptions = {
    measure: core.measure,
    direction: core.settings.direction,
    edgeStyle: core.settings.edgeStyle,
    loopbacks: core.settings.loopbacks,
    minNodeWidth: number("--pq-tree-min-node-width", LAYOUT_DEFAULTS.minNodeWidth),
    maxNodeWidth: number("--pq-tree-max-node-width", LAYOUT_DEFAULTS.maxNodeWidth),
    rankGap: number("--pq-tree-rank-gap", LAYOUT_DEFAULTS.rankGap),
    siblingGap: number("--pq-tree-sibling-gap", LAYOUT_DEFAULTS.siblingGap),
    componentGap: number("--pq-tree-component-gap", LAYOUT_DEFAULTS.componentGap),
    padding: number("--pq-tree-padding", LAYOUT_DEFAULTS.padding),
    groupPadding: number("--pq-tree-group-padding", LAYOUT_DEFAULTS.groupPadding),
    edgeGap: number("--pq-tree-edge-gap", LAYOUT_DEFAULTS.edgeGap),
    labelGap: number("--pq-tree-label-gap", LAYOUT_DEFAULTS.labelGap),
    mediaGap: number("--pq-tree-media-gap", LAYOUT_DEFAULTS.mediaGap),
    fontFamily,
    fontSize,
    fontWeight,
    lineHeight,
    padX: number("--pq-tree-node-pad-x", LAYOUT_DEFAULTS.padX),
    padY: number("--pq-tree-node-pad-y", LAYOUT_DEFAULTS.padY),
    shapeFor: (node) => node.shape ?? core.preset?.shapeFor?.(node.kind) ?? "rounded",
  };
  const options: LayoutOptions = {
    ...base,
    ...definedValues(core.layoutOptions),
    measure: core.measure,
    direction: core.settings.direction,
    edgeStyle: core.settings.edgeStyle,
    loopbacks: core.settings.loopbacks,
  };
  const style: TextStyle = {
    fontFamily: options.fontFamily ?? fontFamily,
    fontSize: options.fontSize ?? fontSize,
    fontWeight: options.fontWeight ?? fontWeight,
    lineHeight: options.lineHeight ?? lineHeight,
    padX: options.padX ?? LAYOUT_DEFAULTS.padX,
    padY: options.padY ?? LAYOUT_DEFAULTS.padY,
  };
  const signature = [
    style.fontFamily,
    style.fontSize,
    style.fontWeight,
    style.lineHeight,
    style.padX,
    style.padY,
    options.minNodeWidth,
    options.maxNodeWidth,
    options.rankGap,
    options.siblingGap,
    options.componentGap,
    options.padding,
    options.groupPadding,
    options.edgeGap,
    options.labelGap,
    options.mediaGap,
    radius,
    options.direction,
    options.loopbacks,
  ].join("|");
  return { options, radius, signature, style };
}

export function draw(core: DiagramCore, fitAfter: boolean): void {
  if (core.destroyed) return;
  syncNarrow(core);
  const document = core.document;
  if (!core.doc.nodes.length) {
    core.svg?.remove();
    core.svg = undefined;
    core.viewport = undefined;
    core.layoutResult = undefined;
    showEmpty(core);
    syncOutline(core);
    syncView(core);
    renderState(core);
    renderDiagnostics(core);
    return;
  }
  clearEmpty(core);
  const { options, radius, signature, style } = layoutOptions(core);
  const result = runLayout(core.doc, options);
  core.layoutResult = result;
  const kinds = core.preset?.kinds
    ? Object.keys(core.preset.kinds)
    : ["action", "decision", "end"];
  const svg = renderSvg(core.doc, result, {
    title: titleText(core),
    description: core.options.description,
    showStart: core.options.showStart,
    theme: core.settings.theme,
    messages: core.messages,
    document,
    textStyle: style,
    mediaGap: options.mediaGap,
    radius,
    kinds,
    shapes: core.preset?.shapes,
    icons: core.preset?.icons,
    direction: options.direction,
  });
  const viewport = document.createElementNS("http://www.w3.org/2000/svg", "g");
  viewport.setAttribute("class", "pq-viewport");
  for (const child of [...svg.childNodes]) {
    if (child.nodeType === 1) {
      const element = child as Element;
      if (element.tagName === "title" || element.tagName === "desc") continue;
      viewport.append(child);
    }
  }
  svg.append(viewport);
  core.svg?.remove();
  core.canvas.append(svg);
  core.svg = svg;
  core.viewport = viewport;
  core.metricSignature = signature;
  syncSvgSize(core);
  updateSvgA11y(core);
  syncOutline(core);
  syncView(core);
  renderDiagnostics(core);
  renderState(core);
  if (fitAfter) {
    fit(core, { minScale: core.state.mode === "edit" ? ZOOM_MIN : FIT_MIN });
  } else if (core.state.selected) {
    centerOn(core, core.state.selected);
  } else {
    applyViewport(core);
  }
  if (!core.introTimer && core.state.motion === "full") {
    core.element.setAttribute("data-intro", "");
    core.introTimer = windowOf(core).setTimeout(() => {
      core.element.removeAttribute("data-intro");
      core.svg?.classList.remove("pq-draw-in");
    }, 700);
  }
  emit(core, "render", { doc: core.doc });
}

export function renderState(core: DiagramCore): void {
  core.element.dataset.mode = core.state.mode;
  core.element.dataset.view = core.state.view;
  core.element.dataset.motion = core.state.motion;
  core.toolbar?.setView(core.state.view);
  core.toolbar?.setPlaying(core.state.mode === "walk");
  core.toolbar?.setFullscreen(core.fullscreen);
  core.toolbar?.setSettingsOpen(core.state.settingsOpen);
  const path = core.state.path;
  const pathSet = new Set(path);
  const pathEdges = new Set<string>();
  for (let index = 1; index < path.length; index++) {
    pathEdges.add(`${path[index - 1]}\u0000${path[index]}`);
  }
  const walk = core.state.walk;
  const choices = new Set<string>();
  const choiceNodes = new Set<string>();
  if (walk) {
    for (const edge of visibleOutgoing(core.doc, walk.current)) {
      choices.add(edge.id);
      choiceNodes.add(edge.to);
    }
  }
  const focusId = core.state.selected ?? walk?.current ?? getStart(core.doc)?.id;
  for (const element of core.svg?.querySelectorAll<NodeElement>(".pq-node") ?? []) {
    const id = element.dataset.nodeId ?? "";
    const isPath = pathSet.has(id);
    const isChoice = choiceNodes.has(id);
    const dim = path.length > 0 && !isPath && !isChoice;
    element.classList.toggle("is-selected", core.state.selected === id);
    element.classList.toggle("is-path", isPath);
    element.classList.toggle("is-dim", dim);
    element.classList.toggle("is-hover", core.hoverId === id);
    element.classList.toggle("is-current", walk?.current === id);
    element.classList.toggle("is-choice", isChoice);
    element.setAttribute("aria-pressed", String(core.state.selected === id));
    element.setAttribute("tabindex", id === focusId ? "0" : "-1");
  }
  for (const element of core.svg?.querySelectorAll<SVGGElement>(".pq-edge") ?? []) {
    const from = element.dataset.edgeFrom ?? "";
    const to = element.dataset.edgeTo ?? "";
    const id = element.dataset.edgeId ?? "";
    const isPath = pathEdges.has(`${from}\u0000${to}`);
    const isChoice = choices.has(id);
    element.classList.toggle("is-path", isPath);
    element.classList.toggle("is-choice", isChoice);
    element.classList.toggle("is-dim", path.length > 0 && !isPath && !isChoice);
  }
  core.stage.classList.toggle("has-detail", core.detail.isOpen && core.detailPinned);
  core.detail.element.classList.toggle(
    "is-preview",
    core.detail.isOpen && !core.detailPinned,
  );
  for (const row of core.outline?.querySelectorAll<HTMLElement>("[data-node-id]") ?? []) {
    const selected = row.dataset.nodeId === core.state.selected;
    row.classList.toggle("is-selected", selected);
    if (selected) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
  }
}

export function setView(core: DiagramCore, view: ViewKind): void {
  if (core.state.view === view) return;
  core.state.view = view;
  syncView(core);
  renderState(core);
  focusCurrentView(core);
}

export function syncView(core: DiagramCore): void {
  core.element.dataset.view = core.state.view;
  const list = core.state.view === "list";
  core.canvas.inert = list;
  core.list.inert = !list;
  core.canvas.setAttribute("aria-hidden", String(list));
  core.list.setAttribute("aria-hidden", String(!list));
  core.toolbar?.setView(core.state.view);
}

export function focusCurrentView(core: DiagramCore): void {
  windowOf(core).requestAnimationFrame(() => {
    const id = core.state.selected ?? getStart(core.doc)?.id;
    if (core.state.view === "list") {
      const row = id
        ? core.outline?.querySelector<HTMLElement>(
            `[data-node-id="${escapeSelector(id)}"]`,
          )
        : undefined;
      row?.focus();
    } else if (id) {
      nodeElement(core, id)?.focus({ preventScroll: true });
    }
  });
}

export function syncNarrow(core: DiagramCore): void {
  const width = core.element.clientWidth;
  core.element.toggleAttribute("data-narrow", width > 0 && width < 520);
}

export function applyResize(core: DiagramCore): void {
  if (core.destroyed) return;
  syncNarrow(core);
  const { signature } = layoutOptions(core);
  if (signature !== core.metricSignature) {
    draw(core, !core.state.userZoomed);
    return;
  }
  syncSvgSize(core);
  if (!core.state.userZoomed) {
    fit(core, { minScale: core.state.mode === "edit" ? ZOOM_MIN : FIT_MIN });
  } else {
    applyViewport(core);
  }
}

export function afterResize(core: DiagramCore): void {
  windowOf(core).requestAnimationFrame(() => applyResize(core));
}

export function observe(core: DiagramCore): void {
  const view = core.document.defaultView;
  const Observer = view?.ResizeObserver;
  if (Observer) {
    core.observer = new Observer(() => applyResize(core));
    core.observer.observe(core.element);
    core.canvasObserver = new Observer(() => {
      if (core.destroyed) return;
      syncSvgSize(core);
      if (!core.state.userZoomed) fit(core, { minScale: FIT_MIN });
      else applyViewport(core);
    });
    core.canvasObserver.observe(core.canvas);
  } else {
    core.windowResize = () => applyResize(core);
    windowOf(core).addEventListener("resize", core.windowResize);
  }
}

export function observeMotion(core: DiagramCore): void {
  try {
    core.motionQuery = windowOf(core).matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!core.motionQuery) return;
    core.motionListener = () => {
      if (core.settings.motion !== "auto" || core.destroyed) return;
      applySettingsAttributes(core);
      if (core.state.motion !== "full") {
        core.element.removeAttribute("data-intro");
      }
    };
    core.motionQuery.addEventListener("change", core.motionListener);
  } catch {
    core.motionQuery = undefined;
  }
}

export function rewriteOnFontLoad(core: DiagramCore): void {
  const document = core.document as Document & { fonts?: { ready?: Promise<unknown> } };
  const ready = document.fonts?.ready;
  if (!ready || typeof ready.then !== "function") return;
  ready
    .then(() => {
      if (core.destroyed) return;
      core.measureCache.clear();
      draw(core, !core.state.userZoomed);
    })
    .catch(() => undefined);
}

