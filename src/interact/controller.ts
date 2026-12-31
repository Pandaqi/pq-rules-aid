import type {
  Diagnostic,
  Direction,
  EdgeStyle,
  GraphDoc,
  NodeId,
} from "../model/types";
import { isDirection, isEdgeStyle } from "../model/types";
import { getStart, nodeById } from "../model/doc";
import type { LayoutOptions, LayoutResult } from "../layout/contract";
import type { Messages } from "../i18n/types";
import { onMessagesRegistered } from "../i18n/translate";
import { normalizeLocale } from "../i18n/direction";
import { VERSION } from "../core/version";
import { themeName, type TreeTheme } from "../theme/wear";
import type {
  DiagramEventMap,
  DiagramEventName,
  DiagramOptions,
  DiagramPresetLike,
  Mode,
  ViewKind,
  ViewSettings,
} from "./types";
import {
  createState,
  emit,
  type DiagramCore,
  type ToolbarButtonHandle,
  type ToolbarButtonSpec,
  type ViewSnapshot,
} from "./diagram/core";
import {
  applySettingsAttributes,
  getSettings as readSettings,
  maybeLoadPersisted,
} from "./diagram/settings";
import {
  resetSettings as resetSettingsState,
  setLayoutOptions as updateLayoutOptions,
  setSettings as updateSettings,
} from "./diagram/settings/update";
import {
  loadLocaleMessages,
  localeReady,
  reloadMessages,
  setLocale as updateLocale,
  setMessages as updateMessages,
} from "./diagram/locale";
import {
  buildChrome,
  clearError,
  showError,
  showNotice,
  type ChromeHandlers,
} from "./diagram/chrome";
import {
  applyDoc,
  draw,
  redraw,
  observe,
  observeMotion,
  rewriteOnFontLoad,
  setView as setDiagramView,
  syncView,
} from "./diagram/present";
import { centerOn, fit as fitViewport } from "./diagram/viewport";
import { attachKeyboard, attachPointer } from "./diagram/input";
import { destroyDiagram, setDoc as applyDocument } from "./diagram/lifecycle";
import {
  captureView as snapshotView,
  closeDetail,
  focusNode as focusDiagramNode,
  getNodeElement as readNodeElement,
  getSelection as readSelection,
  restoreView as restoreSnapshot,
  openStep as openDiagramStep,
  select as selectNode,
} from "./diagram/selection";
import {
  play as playWalk,
  stop as stopWalk,
  walkBack,
  walkRestart,
  walkStep,
} from "./diagram/walk";
import { expandStep as expandDiagramStep } from "./diagram/settings/levels";
import type { ViewLevel } from "../model/brief";
import {
  addToolbarButton as addButton,
  bindRule as bindNodeRule,
  getRule as readRule,
  highlightNodes as highlightDiagramNodes,
  highlightRule as highlightDiagramRule,
  onToolbarAction,
  setHeight as setDiagramHeight,
  setHelpOpen,
  setMode as setDiagramMode,
  setSearchOpen,
  setSettingsOpen,
  setSettingsVisible as setDiagramSettingsVisible,
  setToolbarVisible as setDiagramToolbarVisible,
} from "./diagram/actions";
import { downloadPNG as exportPNG, downloadSVG as exportSVG, print as printTreeView, watchBrowserPrint } from "./diagram/export";

export type * from "./types";
export type { ToolbarButtonSpec, ToolbarButtonHandle, ViewSnapshot } from "./diagram/core";

/**
 * Owns one host element, its document, its interaction state and its chrome.
 * The facade delegates to feature modules; layout and render stay pure.
 */
export class Diagram {
  static readonly version = VERSION;
  readonly version = VERSION;
  readonly element: HTMLElement;
  private readonly c: DiagramCore;

  constructor(element: HTMLElement, options: DiagramOptions = {}) {
    if (!element) throw new Error("@pandaqi/pq-rules-aid: Diagram needs a host element.");
    this.element = element;
    element.classList.add("pq-tree", "pq-tree--host");
    const state = createState(element, options);
    let c: DiagramCore;
    const handlers: ChromeHandlers = {
      onToolbar: (action) => onToolbarAction(c, action),
      onCloseDetail: () => closeDetail(c, true),
      onSelect: (id) => {
        selectNode(c, id);
        focusDiagramNode(c, id);
      },
      onRule: (rule, node) => emit(c, "ruleclick", { rule, node }),
      onStartHere: (id) => playWalk(c, id),
      onTrace: (id) => {
        selectNode(c, id);
        centerOn(c, id, true);
      },
      onChoose: (edgeId) => walkStep(c, edgeId),
      onExpand: (id) => expandDiagramStep(c, id),
      onShowFull: () => updateSettings(c, { detail: "full" }),
      onBack: () => walkBack(c),
      onRestart: () => walkRestart(c),
      onExit: () => stopWalk(c),
      onSettingsChange: (patch) => updateSettings(c, patch),
      onSettingsReset: () => resetSettingsState(c),
      onSettingsClose: () => setSettingsOpen(c, false),
      onSearchPick: (id) => {
        setSearchOpen(c, false);
        openDiagramStep(c, id);
      },
      onSearchClose: () => setSearchOpen(c, false),
      onHelpClose: () => setHelpOpen(c, false),
    };
    c = Object.assign(state, buildChrome(state, handlers));
    this.c = c;
    syncView(c);
    c.hooks = {
      selectNode: (id) => selectNode(c, id),
      reloadMessages: () => reloadMessages(c),
      onLocaleChange: (locale) => this.onLocaleChange(locale),
      redraw: () => redraw(c),
    };

    // A language script can load after the diagram. Refresh once its table
    // registers, without polling or redrawing the SVG.
    c.messagesUnsubscribe = onMessagesRegistered((code) => {
      if (normalizeLocale(code) === normalizeLocale(c.settings.locale)) {
        reloadMessages(c);
      }
    });
    attachPointer(c);
    attachKeyboard(c);
    applySettingsAttributes(c);
    maybeLoadPersisted(c);
    applySettingsAttributes(c);
    c.settingsPanel.setValues(c.settings);
    // A stored language choice replaces the first guess before the first draw.
    if (normalizeLocale(c.settings.locale) !== normalizeLocale(c.messages.locale)) {
      reloadMessages(c);
    }
    applyDoc(c, false, c.modeRequest);
    if (
      options.step &&
      c.state.mode !== "walk" &&
      nodeById(c.fullDoc, options.step)
    ) {
      c.initialStepDone = true;
      openDiagramStep(c, options.step);
    }
    observe(c);
    observeMotion(c);
    rewriteOnFontLoad(c);
    watchBrowserPrint(c);
    if (c.modeRequest === "walk" && this.hasWalk) playWalk(c);
    if (!localeReady(c, c.requestedLocale)) {
      element.setAttribute("data-i18n-pending", "");
      void loadLocaleMessages(c, c.requestedLocale);
    }
  }

  get messages(): Messages {
    return this.c.messages;
  }

  set messages(value: Messages) {
    this.c.messages = value;
  }

  get preset(): DiagramPresetLike | undefined {
    return this.c.preset;
  }

  /** The complete document, also while the short view is active. */
  get doc(): GraphDoc {
    return this.c.fullDoc;
  }

  /** The document that is on screen now. */
  get visibleDoc(): GraphDoc {
    return this.c.doc;
  }

  get fullDoc(): GraphDoc {
    return this.c.fullDoc;
  }

  get isBrief(): boolean {
    return this.c.settings.detail === "brief";
  }

  /** The current view: short, medium or full. */
  get detail(): ViewLevel {
    return this.c.settings.detail;
  }

  setDetail(detail: ViewLevel): void {
    this.setSettings({ detail });
  }

  /** Open the steps behind one step of a short view. */
  expandStep(id: NodeId): void {
    expandDiagramStep(this.c, id);
  }

  get diagnostics(): Diagnostic[] {
    return [...this.c.diagnostics];
  }

  get errors(): Diagnostic[] {
    return this.c.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  }

  get warnings(): Diagnostic[] {
    return this.c.diagnostics.filter((diagnostic) => diagnostic.severity === "warning");
  }

  get startId(): NodeId | undefined {
    return getStart(this.c.doc)?.id;
  }

  get direction(): Direction {
    return this.c.state.direction;
  }

  get edgeStyle(): EdgeStyle {
    return this.c.settings.edgeStyle;
  }

  get layoutResult(): LayoutResult | undefined {
    return this.c.layoutResult;
  }

  get svg(): SVGSVGElement | undefined {
    return this.c.svg;
  }

  get view(): ViewKind {
    return this.c.state.view;
  }

  get mode(): Mode {
    return this.c.state.mode;
  }

  get hasWalk(): boolean {
    return this.c.preset?.features?.walk === true;
  }

  /** The current viewport scale. The editor maps pointer deltas with it. */
  get zoom(): number {
    return this.c.state.zoom;
  }

  get settings(): ViewSettings {
    return readSettings(this.c);
  }

  setDoc(doc: GraphDoc, diagnostics: Diagnostic[] = [], keepView = false): void {
    applyDocument(this.c, doc, diagnostics, keepView);
  }

  getDoc(): GraphDoc {
    return this.c.fullDoc;
  }

  /** Switch between the friendly short view and the complete tree. */
  setBrief(brief: boolean): void {
    this.setSettings({ detail: brief ? "brief" : "full" });
  }

  setTheme(theme: TreeTheme): void {
    this.c.options = { ...this.c.options, theme };
    this.setSettings({ theme: themeName(theme) });
  }

  setDirection(direction: Direction): void {
    if (!isDirection(direction)) return;
    this.setSettings({ direction });
  }

  setEdgeStyle(style: EdgeStyle): void {
    if (!isEdgeStyle(style)) return;
    this.setSettings({ edgeStyle: style });
  }

  setMode(mode: Mode): void {
    setDiagramMode(this.c, mode);
  }

  /** Turn spoken step callouts on or off. */
  setVoice(enabled: boolean): void {
    this.setSettings({ voice: enabled === true });
  }

  get voice(): boolean {
    return this.c.settings.voice;
  }

  /**
   * Add one extra toolbar button. Used by the editor entry so the core never
   * imports the editor. Returns a handle, or undefined when there is no toolbar.
   */
  addToolbarButton(spec: ToolbarButtonSpec): ToolbarButtonHandle | undefined {
    return addButton(this.c, spec);
  }

  /** The rendered SVG group for one node, or null. The editor draws over it. */
  getNodeElement(id: NodeId): SVGGElement | null {
    return readNodeElement(this.c, id);
  }

  setView(view: ViewKind): void {
    setDiagramView(this.c, view);
  }

  setLocale(locale: string, messages?: Partial<Messages>): void {
    updateLocale(this.c, locale, messages);
  }

  /** Hook for a preset that also translates the tree text. */
  protected onLocaleChange(_locale: string): void {}

  setMessages(messages: Partial<Messages>): void {
    updateMessages(this.c, messages);
  }

  setLayoutOptions(patch: Partial<LayoutOptions>): void {
    updateLayoutOptions(this.c, patch);
  }

  getSettings(): ViewSettings {
    return readSettings(this.c);
  }

  setSettings(patch: Partial<ViewSettings>): void {
    updateSettings(this.c, patch);
  }

  resetSettings(): void {
    resetSettingsState(this.c);
  }

  select(id: NodeId | null): void {
    selectNode(this.c, id);
  }

  getSelection(): NodeId | null {
    return readSelection(this.c);
  }

  /**
   * Select a step from a shared link. When the short view hides it, open the
   * full tree first, then select and centre it.
   */
  openStep(id: NodeId): void {
    openDiagramStep(this.c, id);
  }

  /** Capture the reader's place before a same-tree text swap, such as a locale change. */
  protected captureView(): ViewSnapshot | null {
    return snapshotView(this.c);
  }

  /** Put the reader back on the same step and zoom after the new text lands. */
  protected restoreView(snapshot: ViewSnapshot): void {
    restoreSnapshot(this.c, snapshot);
  }

  render(): void {
    draw(this.c, true);
  }

  fit(options: { maxScale?: number; minScale?: number } = {}): void {
    fitViewport(this.c, options);
  }

  focusNode(id: NodeId, options: { focus?: boolean; smooth?: boolean } = {}): void {
    focusDiagramNode(this.c, id, options);
  }

  play(from?: NodeId): void {
    playWalk(this.c, from);
  }

  stop(): void {
    stopWalk(this.c);
  }

  print(): void {
    printTreeView(this.c);
  }

  downloadSVG(): void {
    exportSVG(this.c);
  }

  async downloadPNG(): Promise<void> {
    await exportPNG(this.c);
  }

  on<K extends DiagramEventName>(
    event: K,
    fn: (data: DiagramEventMap[K]) => void,
  ): () => void {
    let set = this.c.listeners.get(event);
    if (!set) {
      set = new Set();
      this.c.listeners.set(event, set);
    }
    set.add(fn as (data: never) => void);
    return () => {
      set?.delete(fn as (data: never) => void);
    };
  }

  bindRule(id: NodeId, rule: string): void {
    bindNodeRule(this.c, id, rule);
  }

  getRule(id: NodeId): string | undefined {
    return readRule(this.c, id);
  }

  highlightRule(rule: string, duration = 2000): NodeId[] {
    return highlightDiagramRule(this.c, rule, duration);
  }

  highlightNodes(ids: NodeId[], duration = 2000): void {
    highlightDiagramNodes(this.c, ids, duration);
  }

  setToolbarVisible(visible: boolean): void {
    setDiagramToolbarVisible(this.c, visible);
  }

  setSettingsVisible(visible: boolean): void {
    setDiagramSettingsVisible(this.c, visible);
  }

  setHeight(height?: string): void {
    setDiagramHeight(this.c, height);
  }

  showError(message: string): void {
    showError(this.c, message);
  }

  /** A non-error note, with an optional action button (the share link uses it). */
  showNotice(message: string, action?: { label: string; onClick: () => void }): void {
    showNotice(this.c, message, action);
  }

  clearError(): void {
    clearError(this.c);
  }

  destroy(): void {
    destroyDiagram(this.c);
  }
}
