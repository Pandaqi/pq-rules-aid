import type {
  Diagnostic,
  Direction,
  EdgeStyle,
  GraphDoc,
  GraphEdge,
  GraphNode,
  NodeId,
} from "../model/types";
import { DIRECTIONS, emptyDoc, isDirection, isEdgeStyle } from "../model/types";
import { getStart, nodeById, outgoing, visibleOutgoing } from "../model/doc";
import { briefDoc, isLargeTree } from "../model/brief";
import type {
  LayoutOptions,
  LayoutResult,
  Measure,
  TextStyle,
} from "../layout/contract";
import { LAYOUT_DEFAULTS, layout as runLayout } from "../layout";
import {
  downloadBlob,
  estimateTextWidth,
  exportPngBlob,
  exportSvgString,
  nameFor,
  printTree,
  render as renderSvg,
} from "../render";
import type { Messages } from "../i18n/types";
import { normalizeLocale } from "../i18n/direction";
import { LOCALES, localeInfo } from "../i18n/registry";
import {
  formatDiagnostic,
  getMessages,
  isMessagesLoaded,
  loadMessages as loadLocaleTable,
  matchLocale,
  mergeMessages,
  preferLocale,
  resolveLocale,
  translate,
} from "../i18n/translate";
import { VERSION } from "../version";
import type {
  DiagramChange,
  DiagramEventMap,
  DiagramEventName,
  DiagramOptions,
  DiagramPresetLike,
  InteractionState,
  Mode,
  MotionPreference,
  ResolvedMotion,
  ViewKind,
  ViewOptions,
  ViewSettings,
  WalkState,
} from "./types";
import { h, isTextField, uniqueId } from "./dom";
import { Toolbar, type ToolbarAction } from "./toolbar";
import { SettingsPanel } from "./settings-panel";
import { DetailCard } from "./detail";
import { WalkBar } from "./walk";
import { createOutline } from "./outline";
import { edgeAriaLabel, nodeAriaLabel, plainText } from "./text";

export type {
  DiagramChange,
  DiagramEventMap,
  DiagramEventName,
  DiagramOptions,
  DiagramPresetLike,
  InteractionState,
  Mode,
  MotionPreference,
  PresetDefaults,
  ResolvedMotion,
  ViewKind,
  ViewOptions,
  ViewSettings,
} from "./types";

/** A small extra button for the toolbar; the editor uses it for its Edit button. */
export interface ToolbarButtonSpec {
  id: string;
  label: string;
  onClick: () => void;
}

export interface ToolbarButtonHandle {
  remove(): void;
  setLabel(label: string): void;
}

export interface ViewSnapshot {
  selected: NodeId | null;
  path: NodeId[];
  zoom: number;
  pan: { x: number; y: number };
  userZoomed: boolean;
  view: ViewKind;
  detail: NodeId | null;
  detailPinned: boolean;
}

const ZOOM_MIN = 0.2;
// Auto-fit keeps wide trees readable and lets the reader pan. The fit button
// still shows the whole tree.
const FIT_MIN = 0.6;
const ZOOM_MAX = 3;
const NUMBER_TOKENS = {
  fontSize: "--pq-tree-font-size",
  maxNodeWidth: "--pq-tree-max-node-width",
  rankGap: "--pq-tree-rank-gap",
  siblingGap: "--pq-tree-sibling-gap",
  padding: "--pq-tree-padding",
} as const;

type NumberSetting = keyof typeof NUMBER_TOKENS;
type NodeElement = SVGGElement;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function mergeMessagePatches(
  base?: Partial<Messages>,
  override?: Partial<Messages>,
): Partial<Messages> | undefined {
  if (!base) return override;
  if (!override) return base;
  return {
    ...base,
    ...override,
    codes: { ...base.codes, ...override.codes },
    strings: { ...base.strings, ...override.strings },
    ui: { ...base.ui, ...override.ui },
  } as Partial<Messages>;
}

function definedValues<T extends object>(source: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) (result as Record<string, unknown>)[key] = value;
  }
  return result;
}

function hashDoc(doc: GraphDoc): string {
  let hash = 2166136261;
  const add = (value: string): void => {
    for (let index = 0; index < value.length; index++) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
  };
  add(doc.meta.title ?? "");
  for (const node of doc.nodes) add(`${node.id}\u0000${node.text}\u0000${node.kind}`);
  for (const edge of doc.edges) add(`${edge.from}\u0000${edge.to}\u0000${edge.label ?? ""}`);
  return (hash >>> 0).toString(36);
}

/** Shortest path following every edge; the start itself has a one-node path. */
function shortestPath(doc: GraphDoc, startId: NodeId | undefined, targetId: NodeId): NodeId[] {
  if (!startId) return [targetId];
  if (startId === targetId) return [startId];
  const nodes = new Set(doc.nodes.map((node) => node.id));
  if (!nodes.has(startId) || !nodes.has(targetId)) return [targetId];
  const previous = new Map<NodeId, NodeId>();
  const queue: NodeId[] = [startId];
  const seen = new Set<NodeId>([startId]);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const edge of doc.edges) {
      if (edge.from !== current || seen.has(edge.to) || !nodes.has(edge.to)) continue;
      seen.add(edge.to);
      previous.set(edge.to, current);
      if (edge.to === targetId) {
        const path: NodeId[] = [targetId];
        let cursor = targetId;
        while (cursor !== startId) {
          const parent = previous.get(cursor);
          if (!parent) return [targetId];
          path.unshift(parent);
          cursor = parent;
        }
        return path;
      }
      queue.push(edge.to);
    }
  }
  return [targetId];
}

function nextDirection(direction: Direction): Direction {
  const index = DIRECTIONS.indexOf(direction);
  return DIRECTIONS[(index + 1) % DIRECTIONS.length];
}

/**
 * Owns one host element, its document, its interaction state and its chrome.
 * Layout and render stay pure; hover, selection and walk steps only toggle
 * classes and never rebuild the SVG.
 */
export class Diagram {
  static readonly version = VERSION;
  readonly version = VERSION;
  readonly element: HTMLElement;
  messages: Messages;
  readonly preset?: DiagramPresetLike;

  private _doc: GraphDoc;
  private _fullDoc: GraphDoc;
  private _diagnostics: Diagnostic[] = [];
  private _layoutResult?: LayoutResult;
  private _svg?: SVGSVGElement;
  private _viewport?: SVGGElement;
  private _observer?: ResizeObserver;
  private _canvasObserver?: ResizeObserver;
  private _windowResize?: () => void;
  private _metricSignature = "";
  private _measureCache = new Map<string, number>();
  private _measure: Measure;
  private _layoutOptions: Partial<Omit<LayoutOptions, "measure">>;
  private _options: ViewOptions;
  private _customMessages?: Partial<Messages>;
  private _hostLang?: string;
  private _hostDir?: string;
  private _settings: ViewSettings;
  private _defaults: ViewSettings;
  private _state: InteractionState;
  private _modeRequest: Mode;
  private _inlineSettings = new Set<NumberSetting>();
  private _settingsKey = "";
  private _loadedSettingsKey = "";
  private _requestedLocale = "en";
  private _messagesToken = 0;
  private readonly _explicitSettings = new Set<keyof ViewSettings>();
  private _destroyed = false;
  private _fullscreen = false;
  private _detailPinned = false;
  private _hoverId: NodeId | null = null;
  private _hoverSuppressedUntil = 0;
  private _ruleBindings = new Map<NodeId, string>();
  private _listeners = new Map<DiagramEventName, Set<(data: never) => void>>();
  private _abort = new AbortController();
  private _document: Document;
  private _stage!: HTMLDivElement;
  private _canvas!: HTMLDivElement;
  private _list!: HTMLDivElement;
  private _outline?: HTMLElement;
  private _live!: HTMLParagraphElement;
  private _inspectedEdge?: SVGGElement;
  private _status!: HTMLDivElement;
  private _diagnosticsBox!: HTMLDivElement;
  private _empty?: HTMLElement;
  private _toolbar?: Toolbar;
  private _settingsPanel!: SettingsPanel;
  private _detail!: DetailCard;
  private _walkBar!: WalkBar;
  private _walkStartId?: NodeId;
  private _motionQuery?: MediaQueryList;
  private _motionListener?: () => void;
  private _introTimer?: number;
  private _smoothTimer?: number;
  private _ruleTimer?: number;
  private _drag?: { id: number; x: number; y: number; panX: number; panY: number; moved: boolean };
  private _suppressClick = false;
  private _pointers = new Map<number, { x: number; y: number }>();
  private _pinch?: {
    distance: number;
    zoom: number;
    panX: number;
    panY: number;
    centerX: number;
    centerY: number;
  };
  private _toolbarVisible: boolean;
  private _settingsVisible: boolean;
  private _silentErrors: boolean;

  constructor(element: HTMLElement, options: DiagramOptions = {}) {
    if (!element) throw new Error("@pandaqi/pq-gametrees: Diagram needs a host element.");
    this.element = element;
    this._document = element.ownerDocument;
    this._options = options;
    this.preset = options.preset;
    this._doc = options.doc ?? emptyDoc();
    this._fullDoc = this._doc;
    this._toolbarVisible = options.toolbar !== false;
    this._settingsVisible = options.settings !== false;
    this._silentErrors = options.silentErrors === true;
    this._layoutOptions = options.layout ?? {};
    this._measure = options.measure ?? this.createMeasure();
    this._hostLang = element.getAttribute("lang") ?? undefined;
    this._hostDir = element.getAttribute("dir") ?? undefined;
    this._customMessages = options.messages;
    const presetMessages = this.preset?.messages;
    this._customMessages = mergeMessagePatches(presetMessages, options.messages);
    const requested = this.preferredLocale();
    this._requestedLocale = requested;
    this.messages = mergeMessages(getMessages(requested), this._customMessages);
    // Keep the requested code while its table loads. No other language is
    // bundled or shown in the meantime.
    this.messages = { ...this.messages, locale: requested };
    element.classList.add("pq-tree", "pq-tree--host");
    this._settings = this.initialSettings();
    this._defaults = { ...this._settings };
    this._modeRequest =
      options.mode === "walk" ? "walk" : options.mode === "edit" ? "edit" : "read";
    this._state = {
      mode: this._modeRequest,
      view: options.view === "list" ? "list" : "tree",
      selected: null,
      path: [],
      walk: null,
      zoom: 1,
      pan: { x: 0, y: 0 },
      userZoomed: false,
      direction: this._settings.direction,
      theme: this._settings.theme,
      locale: this._settings.locale,
      motion: this.resolveMotion(this._settings.motion),
      settingsOpen: false,
    };
    this.buildChrome();
    this.applySettingsAttributes();
    this.maybeLoadPersisted();
    this.applySettingsAttributes();
    this._settingsPanel.setValues(this._settings);
    // A stored language choice replaces the first guess before the first draw.
    if (normalizeLocale(this._settings.locale) !== normalizeLocale(this.messages.locale)) {
      this.reloadMessages();
    }
    this.applyDoc(false, this._modeRequest);
    this.observe();
    this.observeMotion();
    this.rewriteOnFontLoad();
    if (this._modeRequest === "walk" && this.hasWalk) this.play();
    if (!this.localeReady(this._requestedLocale)) {
      this.element.setAttribute("data-i18n-pending", "");
      void this.loadLocaleMessages(this._requestedLocale);
    }
  }

  /** The locale from the host, the document, the page, or the browser. */
  private preferredLocale(): string {
    const explicit =
      this._options.locale ??
      this._doc.meta.locale ??
      this._hostLang ??
      this._document.documentElement?.lang ??
      this.preset?.defaults?.locale;
    if (explicit) return this.localeFor(explicit);
    const navigator = this.window.navigator;
    return preferLocale([...(navigator?.languages ?? []), navigator?.language]);
  }

  /** True when the host declared a table for this code. */
  private customTableFor(code: string): boolean {
    const custom = normalizeLocale(this._customMessages?.locale ?? "");
    return !!custom && custom === normalizeLocale(code);
  }

  private localeReady(code: string): boolean {
    return isMessagesLoaded(code) || this.customTableFor(code);
  }

  /** A shipped or host-supplied code; anything else becomes the fallback. */
  private localeFor(code: string): string {
    const normalized = normalizeLocale(code || "");
    if (matchLocale(normalized)) return normalized;
    if (this.customTableFor(normalized)) return normalized;
    if (this._options.locales?.some((value) => normalizeLocale(value) === normalized)) {
      return normalized;
    }
    return resolveLocale(normalized);
  }

  /** The complete document, also while the short view is active. */
  get doc(): GraphDoc {
    return this._fullDoc;
  }

  /** The document that is on screen now. */
  get visibleDoc(): GraphDoc {
    return this._doc;
  }

  get fullDoc(): GraphDoc {
    return this._fullDoc;
  }

  get isBrief(): boolean {
    return this._settings.detail === "brief";
  }

  get diagnostics(): Diagnostic[] {
    return [...this._diagnostics];
  }

  get errors(): Diagnostic[] {
    return this._diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  }

  get warnings(): Diagnostic[] {
    return this._diagnostics.filter((diagnostic) => diagnostic.severity === "warning");
  }

  get startId(): NodeId | undefined {
    return getStart(this._doc)?.id;
  }

  get direction(): Direction {
    return this._state.direction;
  }

  get edgeStyle(): EdgeStyle {
    return this._settings.edgeStyle;
  }

  get layoutResult(): LayoutResult | undefined {
    return this._layoutResult;
  }

  get svg(): SVGSVGElement | undefined {
    return this._svg;
  }

  get view(): ViewKind {
    return this._state.view;
  }

  get mode(): Mode {
    return this._state.mode;
  }

  get hasWalk(): boolean {
    return this.preset?.features?.walk === true;
  }

  /** The current viewport scale. The editor maps pointer deltas with it. */
  get zoom(): number {
    return this._state.zoom;
  }

  get settings(): ViewSettings {
    return { ...this._settings };
  }

  setDoc(doc: GraphDoc, diagnostics: Diagnostic[] = []): void {
    if (this._destroyed) return;
    const mode = this._modeRequest;
    this.clearError();
    this._fullDoc = doc;
    this._doc = doc;
    this._diagnostics = [...diagnostics];
    if (this._silentErrors && this.errors.length) {
      console.error("[pq-gametrees]", ...this.errors);
    }
    this._state.walk = null;
    this._state.selected = null;
    this._state.path = [];
    this._detailPinned = false;
    this._detail.close();
    this._walkBar.hide();
    this._walkStartId = undefined;
    this._settingsKey = this.settingsKey();
    this.maybeLoadPersisted();
    this.applyDocMeta();
    this._doc = this._settings.detail === "brief" ? briefDoc(this._fullDoc) : this._fullDoc;
    this.applySettingsAttributes();
    this.applyDoc(false, mode);
    if (mode === "walk" && this.hasWalk && this._doc.nodes.length) this.play();
    this.emit("change", { doc: this._fullDoc, diagnostics: this.diagnostics });
    const EventConstructor =
      this.element.ownerDocument?.defaultView?.CustomEvent ?? CustomEvent;
    this.element.dispatchEvent(
      new EventConstructor("pq:doc", { detail: { doc: this._fullDoc, diagnostics: this.diagnostics } }),
    );
  }

  getDoc(): GraphDoc {
    return this._fullDoc;
  }

  /** Switch between the friendly short view and the complete tree. */
  setBrief(brief: boolean): void {
    this.setSettings({ detail: brief ? "brief" : "full" });
  }

  setTheme(theme: string): void {
    this.setSettings({ theme });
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
    if (mode === "edit") {
      this._explicitSettings.add("detail");
      this._settings.detail = "full";
      this._doc = this._fullDoc;
      this._settingsPanel.setValues(this._settings);
    }
    if (mode === "walk") {
      this._modeRequest = "walk";
      this.play();
      return;
    }
    this._modeRequest = mode;
    if (this._state.mode === "walk") {
      this._state.mode = "read";
      this._state.walk = null;
      this._walkBar.hide();
      this._toolbar?.setPlaying(false);
    }
    this._state.mode = mode;
    this._detailPinned = false;
    this._detail.close();
    this._stage?.classList.remove("has-detail");
    this._walkBar.hide();
    this._renderState();
  }

  /**
   * Add one extra toolbar button. Used by the editor entry so the core never
   * imports the editor. Returns a handle, or undefined when there is no toolbar.
   */
  addToolbarButton(spec: ToolbarButtonSpec): ToolbarButtonHandle | undefined {
    if (!this._toolbar || this._destroyed) return undefined;
    const button = h(this._document, "button", "pq-button pq-button--extra", spec.label);
    button.type = "button";
    button.dataset.action = spec.id;
    button.setAttribute("aria-label", spec.label);
    button.title = spec.label;
    button.addEventListener("click", () => spec.onClick(), { signal: this._abort.signal });
    const group =
      this._toolbar.element.querySelector(".pq-toolbar-group:last-of-type") ??
      this._toolbar.element;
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

  /** The rendered SVG group for one node, or null. The editor draws over it. */
  getNodeElement(id: NodeId): SVGGElement | null {
    return this.nodeElement(id);
  }

  setView(view: ViewKind): void {
    if (this._state.view === view) return;
    this._state.view = view;
    this._syncView();
    this._renderState();
    this._focusCurrentView();
  }

  setLocale(locale: string, messages?: Partial<Messages>): void {
    if (messages) this.mergeCustomMessages(messages);
    this._explicitSettings.add("locale");
    this._settings.locale = this.localeFor(locale);
    this.reloadMessages();
    this.onLocaleChange(this._settings.locale);
    this._settingsPanel.setValues(this._settings);
    this.persist();
    this.emit("settings", { settings: this.getSettings() });
  }

  /** Hook for a preset that also translates the tree text. */
  protected onLocaleChange(_locale: string): void {}

  setMessages(messages: Partial<Messages>): void {
    this.mergeCustomMessages(messages);
    this.reloadMessages();
  }

  setLayoutOptions(patch: Partial<LayoutOptions>): void {
    this._layoutOptions = { ...this._layoutOptions, ...patch };
    this.draw(!this._state.userZoomed);
    this.emit("settings", { settings: this.getSettings() });
  }

  getSettings(): ViewSettings {
    return { ...this._settings };
  }

  setSettings(patch: Partial<ViewSettings>): void {
    for (const key of Object.keys(patch) as (keyof ViewSettings)[]) {
      this._explicitSettings.add(key);
    }
    const next = this.sanitize({ ...this._settings, ...patch });
    const localeChanged = next.locale !== this._settings.locale;
    const directionChanged = next.direction !== this._settings.direction;
    const detailChanged = next.detail !== this._settings.detail;
    this._settings = next;
    if (detailChanged) {
      this._doc = next.detail === "brief" ? briefDoc(this._fullDoc) : this._fullDoc;
      this._state.selected = null;
      this._state.path = [];
      this._state.walk = null;
      this._state.mode = "read";
      this._modeRequest = "read";
      this._detail.close();
      this._walkBar.hide();
      this._toolbar?.setPlaying(false);
    }
    for (const key of Object.keys(patch) as (keyof ViewSettings)[]) {
      if (key in NUMBER_TOKENS) {
        const numeric = key as NumberSetting;
        this.writeNumeric(numeric, next[numeric]);
      }
    }
    this.applySettingsAttributes();
    if (localeChanged) {
      this.reloadMessages();
      this.onLocaleChange(this._settings.locale);
    }
    this._settingsPanel.setValues(this._settings);
    // Rotating always fits; other setting changes keep a manual zoom.
    this.draw(directionChanged || !this._state.userZoomed);
    this.persist();
    this.emit("settings", { settings: this.getSettings() });
  }

  resetSettings(): void {
    for (const key of this._inlineSettings) {
      this.element.style.removeProperty(NUMBER_TOKENS[key]);
    }
    this._inlineSettings.clear();
    const previousLocale = this._settings.locale;
    this._settings = { ...this._defaults };
    this._explicitSettings.clear();
    this._doc = this._fullDoc;
    this.applyDocMeta();
    this._doc = this._settings.detail === "brief" ? briefDoc(this._fullDoc) : this._fullDoc;
    this.applySettingsAttributes();
    this.reloadMessages();
    if (normalizeLocale(previousLocale) !== normalizeLocale(this._settings.locale)) {
      this.onLocaleChange(this._settings.locale);
    }
    this._settingsPanel.setValues(this._settings);
    this.draw(true);
    this.clearPersisted();
    this.emit("settings", { settings: this.getSettings() });
  }

  select(id: NodeId | null): void {
    if (!id) {
      this._state.selected = null;
      this._state.path = [];
      this._detailPinned = false;
      this._detail.close();
      this._renderState();
      return;
    }
    const node = nodeById(this._doc, id);
    if (!node) return;
    this._state.selected = id;
    this._state.path = shortestPath(this._doc, this.startId, id);
    this._detailPinned = this._state.mode !== "edit";
    if (this._state.mode !== "edit") this.openDetail(node, true);
    this._renderState();
    if (this._state.view === "tree") {
      const target = this.nodeElement(id);
      if (target) target.focus({ preventScroll: true });
    } else {
      const row = this._outline?.querySelector<HTMLElement>(
        `[data-node-id="${this.cssEscape(id)}"]`,
      );
      if (row) row.focus();
    }
  }

  getSelection(): NodeId | null {
    return this._state.selected;
  }

  /** Capture the reader's place before a same-tree text swap, such as a locale change. */
  protected captureView(): ViewSnapshot | null {
    if (!this._svg) return null;
    return {
      selected: this._state.selected,
      path: [...this._state.path],
      zoom: this._state.zoom,
      pan: { ...this._state.pan },
      userZoomed: this._state.userZoomed,
      view: this._state.view,
      detail: this._detail.isOpen ? this._detail.nodeId : null,
      detailPinned: this._detailPinned,
    };
  }

  /** Put the reader back on the same step and zoom after the new text lands. */
  protected restoreView(snapshot: ViewSnapshot): void {
    const selected =
      snapshot.selected && nodeById(this._doc, snapshot.selected) ? snapshot.selected : null;
    this._state.selected = selected;
    this._state.path = snapshot.path.filter((id) => !!nodeById(this._doc, id));
    this._state.zoom = snapshot.zoom;
    this._state.pan = { ...snapshot.pan };
    this._state.userZoomed = snapshot.userZoomed;
    this._state.view = snapshot.view;
    this._syncView();
    this.applyViewport();
    this._renderState();
    if (snapshot.detail) {
      const node = nodeById(this._doc, snapshot.detail);
      if (node) this.openDetail(node, snapshot.detailPinned);
    }
  }

  render(): void {
    this.draw(true);
  }

  fit(options: { maxScale?: number; minScale?: number } = {}): void {
    if (!this._layoutResult || !this._svg) return;
    const width = this.canvasWidth();
    const height = this.canvasHeight();
    const bounds = this._layoutResult.bounds;
    const maxScale = options.maxScale ?? 1;
    const fitted = Math.min(
      width / Math.max(1, bounds.w),
      height / Math.max(1, bounds.h),
      maxScale,
    );
    const zoom = clamp(fitted, options.minScale ?? ZOOM_MIN, ZOOM_MAX);
    this._state.zoom = zoom;
    const focusId = this._state.walk?.current ?? this.startId;
    const focus = focusId ? this._layoutResult.boxes.get(focusId) : undefined;
    if (zoom > fitted && focus) {
      // The readability floor made the tree larger than the canvas. Keep the
      // full width when it fits and put the current step, or the start, at the
      // top-left of the overflowing direction.
      const margin = 24;
      const scaledW = bounds.w * zoom;
      const scaledH = bounds.h * zoom;
      this._state.pan = {
        x:
          scaledW <= width
            ? (width - scaledW) / 2
            : margin - (focus.x - bounds.x) * zoom,
        y:
          scaledH <= height
            ? margin
            : margin - (focus.y - bounds.y) * zoom,
      };
    } else {
      // A short tree sits near the top, so its first step is visible without
      // scrolling. A tree taller than the canvas stays centred.
      const spare = height - bounds.h * zoom;
      this._state.pan = {
        x: (width - bounds.w * zoom) / 2,
        y: spare > 0 ? Math.min(spare * 0.25, 36) : spare / 2,
      };
    }
    this._state.userZoomed = false;
    this.applyViewport();
  }

  focusNode(id: NodeId, options: { focus?: boolean; smooth?: boolean } = {}): void {
    const target = this.nodeElement(id);
    if (!target) return;
    if (options.focus !== false) target.focus({ preventScroll: true });
    this.centerOn(id, !!options.smooth);
  }

  play(from?: NodeId): void {
    if (!this.hasWalk || !this._doc.nodes.length) return;
    const start = from && nodeById(this._doc, from) ? from : this.startId;
    if (!start) return;
    this._walkStartId = start;
    this._detailPinned = false;
    this._detail.close();
    this._state.mode = "walk";
    this._state.view = "tree";
    this._state.walk = { current: start, history: [] };
    this._state.selected = start;
    this._state.path = [start];
    this._syncView();
    this.renderWalk();
    this._renderState();
    this._walkBar.element.hidden = false;
    this.centerOn(start, true);
    this.announce(this.t("walk.announce", { text: plainText(nodeById(this._doc, start)?.text ?? "") }));
    this._toolbar?.setPlaying(true);
    this.emit("walkstep", { node: nodeById(this._doc, start)!, path: [start] });
  }

  stop(): void {
    if (this._state.mode !== "walk") return;
    const current = this._state.walk?.current;
    this._state.mode = "read";
    this._state.walk = null;
    this._walkBar.hide();
    this._toolbar?.setPlaying(false);
    if (current) {
      this._state.selected = current;
      this._state.path = shortestPath(this._doc, this.startId, current);
      this.focusNode(current);
    } else {
      this._state.path = [];
    }
    this._renderState();
  }

  print(): void {
    if (!this._svg) return;
    if (this._state.view !== "tree") this.setView("tree");
    const restore = this.temporaryFullView();
    const cleanup = (): void => {
      restore();
      this.window.removeEventListener("afterprint", cleanup);
    };
    this.window.addEventListener("afterprint", cleanup);
    try {
      printTree(this.element, this._svg, this._state.direction, { messages: this.messages });
    } catch (error) {
      cleanup();
      throw error;
    }
  }

  downloadSVG(): void {
    if (!this._svg) return;
    const previous = this.temporaryFullView();
    try {
      const markup = exportSvgString(this._svg, { background: this.surfaceColor() });
      const filename = `${nameFor(this.titleText())}.svg`;
      downloadBlob(
        new Blob([markup], { type: "image/svg+xml;charset=utf-8" }),
        filename,
      );
    } finally {
      previous();
    }
  }

  async downloadPNG(): Promise<void> {
    if (!this._svg) return;
    const previous = this.temporaryFullView();
    try {
      const blob = await exportPngBlob(this._svg, {
        background: this.surfaceColor(),
        scale: 2,
      });
      downloadBlob(blob, `${nameFor(this.titleText())}.png`);
    } catch (error) {
      const message = error instanceof Error ? error.message : this.t("error.export");
      this.showError(message);
    } finally {
      previous();
    }
  }

  on<K extends DiagramEventName>(
    event: K,
    fn: (data: DiagramEventMap[K]) => void,
  ): () => void {
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(fn as (data: never) => void);
    return () => {
      set?.delete(fn as (data: never) => void);
    };
  }

  bindRule(id: NodeId, rule: string): void {
    this._ruleBindings.set(id, rule);
    if (this._state.selected === id) {
      const node = nodeById(this._doc, id);
      if (node) this.openDetail(node, this._detailPinned);
    }
  }

  getRule(id: NodeId): string | undefined {
    return this._ruleBindings.get(id) ?? nodeById(this._doc, id)?.rule;
  }

  highlightRule(rule: string, duration = 2000): NodeId[] {
    const ids = this._doc.nodes
      .filter((node) => this.getRule(node.id) === rule)
      .map((node) => node.id);
    this.highlightNodes(ids, duration);
    return ids;
  }

  highlightNodes(ids: NodeId[], duration = 2000): void {
    if (this._ruleTimer) this.window.clearTimeout(this._ruleTimer);
    const wanted = new Set(ids);
    const nodes = [...(this._svg?.querySelectorAll<NodeElement>(".pq-node") ?? [])];
    for (const element of nodes) element.classList.remove("is-rulebook-active");
    // Force a style flush so a repeat click restarts the flash.
    void this._svg?.getBoundingClientRect();
    for (const element of nodes) {
      if (wanted.has(element.dataset.nodeId ?? "")) element.classList.add("is-rulebook-active");
    }
    this._ruleTimer = this.window.setTimeout(() => {
      for (const element of this._svg?.querySelectorAll<NodeElement>(".pq-node") ?? []) {
        element.classList.remove("is-rulebook-active");
      }
    }, duration);
  }

  setToolbarVisible(visible: boolean): void {
    this._toolbarVisible = visible;
    if (this._toolbar) this._toolbar.element.hidden = !visible;
  }

  setSettingsVisible(visible: boolean): void {
    this._settingsVisible = visible;
    this._toolbar?.setSettingsVisible(visible);
    if (!visible) this.setSettingsOpen(false);
  }

  setHeight(height?: string): void {
    if (height) this.element.style.setProperty("--pq-tree-height", height);
    else this.element.style.removeProperty("--pq-tree-height");
    this.afterResize();
  }

  showError(message: string): void {
    this._status.className = "pq-status pq-error";
    this._status.textContent = message;
    this._status.hidden = false;
  }

  /** A non-error note, with an optional action button (the share link uses it). */
  showNotice(message: string, action?: { label: string; onClick: () => void }): void {
    this._status.className = "pq-status pq-notice";
    this._status.replaceChildren(this._document.createTextNode(message));
    if (action) {
      const button = h(this._document, "button", "pq-button pq-button--small", action.label);
      button.type = "button";
      button.addEventListener("click", action.onClick, { signal: this._abort.signal });
      this._status.append(button);
    }
    this._status.hidden = false;
  }

  clearError(): void {
    this._status.textContent = "";
    this._status.hidden = true;
  }

  destroy(): void {
    if (this._destroyed) return;
    this._destroyed = true;
    this._abort.abort();
    this._observer?.disconnect();
    this._canvasObserver?.disconnect();
    if (this._windowResize) this.window.removeEventListener("resize", this._windowResize);
    if (this._motionQuery && this._motionListener) {
      this._motionQuery.removeEventListener("change", this._motionListener);
    }
    if (this._introTimer) this.window.clearTimeout(this._introTimer);
    if (this._smoothTimer) this.window.clearTimeout(this._smoothTimer);
    if (this._ruleTimer) this.window.clearTimeout(this._ruleTimer);
    this._toolbar = undefined;
    this._settingsPanel.close();
    this._detail.close();
    this._walkBar.hide();
    this._svg?.remove();
    this._svg = undefined;
    this._viewport = undefined;
    this.element.replaceChildren();
    this.element.classList.remove("pq-tree", "pq-tree--host", "pq-fullscreen", "pq-printing");
    this.element.removeAttribute("data-theme");
    this.element.removeAttribute("data-direction");
    this.element.removeAttribute("data-start");
    this.element.removeAttribute("data-mode");
    this.element.removeAttribute("data-view");
    this.element.removeAttribute("data-motion");
    this.element.removeAttribute("data-narrow");
    this.element.removeAttribute("aria-busy");
    this._doc = emptyDoc();
    this._diagnostics = [];
  }

  // ---- construction -----------------------------------------------------

  private get window(): Window {
    return this._document.defaultView ?? (globalThis as unknown as Window);
  }

  private initialSettings(): ViewSettings {
    const meta = this._doc.meta;
    const defaults = this.preset?.defaults;
    const theme = this._options.theme ?? meta.theme ?? defaults?.theme ?? "pandaqi";
    const directionValue =
      this._options.direction ?? meta.direction ?? defaults?.direction ?? "down";
    const fromMeta = meta.edgeStyle;
    const edgeValue =
      this._options.edgeStyle ??
      (isEdgeStyle(fromMeta) ? fromMeta : undefined) ??
      defaults?.edgeStyle ??
      LAYOUT_DEFAULTS.edgeStyle;
    const motion =
      this._options.motion ??
      (meta.motion as MotionPreference | undefined) ??
      defaults?.motion ??
      "auto";
    const numeric = (name: string, fallback: number): number => {
      const raw = this.token(name);
      const value = parseFloat(raw);
      return Number.isFinite(value) ? value : fallback;
    };
    return {
      theme: this.resolveTheme(theme),
      direction: isDirection(directionValue) ? directionValue : "down",
      fontSize:
        this._options.layout?.fontSize ??
        defaults?.fontSize ??
        numeric("--pq-tree-font-size", LAYOUT_DEFAULTS.fontSize),
      maxNodeWidth:
        this._options.layout?.maxNodeWidth ??
        defaults?.maxNodeWidth ??
        numeric("--pq-tree-max-node-width", LAYOUT_DEFAULTS.maxNodeWidth),
      rankGap:
        this._options.layout?.rankGap ??
        defaults?.rankGap ??
        numeric("--pq-tree-rank-gap", LAYOUT_DEFAULTS.rankGap),
      siblingGap:
        this._options.layout?.siblingGap ??
        defaults?.siblingGap ??
        numeric("--pq-tree-sibling-gap", LAYOUT_DEFAULTS.siblingGap),
      padding:
        this._options.layout?.padding ??
        defaults?.padding ??
        numeric("--pq-tree-padding", LAYOUT_DEFAULTS.padding),
      edgeStyle: isEdgeStyle(edgeValue) ? edgeValue : "curve",
      motion: motion === "full" || motion === "reduced" || motion === "none" ? motion : "auto",
      locale: this.messages.locale,
      detail: this._options.brief ? "brief" : "full",
      loopbacks:
        this._options.loopbacks ??
        (meta.loopbacks === "full"
          ? "full"
          : meta.loopbacks === "auto"
            ? "auto"
            : (this._options.preset?.defaults?.loopbacks ?? "full")),
    };
  }

  private sanitize(settings: ViewSettings): ViewSettings {
    const direction = isDirection(settings.direction) ? settings.direction : "down";
    const edgeStyle = isEdgeStyle(settings.edgeStyle) ? settings.edgeStyle : "curve";
    const motion: MotionPreference =
      settings.motion === "full" ||
      settings.motion === "reduced" ||
      settings.motion === "none" ||
      settings.motion === "auto"
        ? settings.motion
        : "auto";
    return {
      theme: this.resolveTheme(String(settings.theme || "neutral")),
      direction,
      fontSize: clamp(Math.round(Number(settings.fontSize) || 15), 11, 22),
      maxNodeWidth: clamp(Math.round(Number(settings.maxNodeWidth) || 240), 140, 360),
      rankGap: clamp(Math.round(Number(settings.rankGap) || 56), 24, 120),
      siblingGap: clamp(Math.round(Number(settings.siblingGap) || 28), 12, 80),
      padding: clamp(Math.round(Number(settings.padding) || 24), 8, 64),
      edgeStyle,
      motion,
      locale: this.localeFor(settings.locale || this.messages.locale),
      detail: settings.detail === "brief" ? "brief" : "full",
      loopbacks: settings.loopbacks === "full" ? "full" : "auto",
    };
  }

  private buildChrome(): void {
    const document = this._document;
    const signal = this._abort.signal;
    this.element.replaceChildren();
    if (this._options.height) this.element.style.setProperty("--pq-tree-height", this._options.height);

    this._status = h(document, "div", "pq-status pq-error");
    this._status.hidden = true;
    this._status.setAttribute("role", "alert");
    this._status.setAttribute("aria-live", "assertive");

    this._diagnosticsBox = h(document, "div", "pq-diagnostics pq-error");
    this._diagnosticsBox.hidden = true;
    this._diagnosticsBox.setAttribute("role", "alert");

    this._toolbar = new Toolbar(document, this.messages, {
      walk: this.hasWalk,
      settings: this._settingsVisible,
      onAction: (action) => this.onToolbar(action),
    });
    this._toolbar.element.hidden = !this._toolbarVisible;

    this._stage = h(document, "div", "pq-stage");
    this._canvas = h(document, "div", "pq-canvas");
    this._canvas.dataset.pqCanvas = "";
    this._canvas.tabIndex = -1;
    this._list = h(document, "div", "pq-list");
    this._list.inert = true;
    this._list.setAttribute("aria-hidden", "true");

    this._detail = new DetailCard(document, this.messages, {
      onClose: () => this.closeDetail(true),
      onSelect: (id) => {
        this.select(id);
        this.focusNode(id);
      },
      onRule: (rule, node) => this.emit("ruleclick", { rule, node }),
      onStartHere: (id) => this.play(id),
      onTrace: (id) => {
        this.select(id);
        this.centerOn(id, true);
      },
    });
    this._walkBar = new WalkBar(document, this.messages, {
      onChoose: (edgeId) => this.walkStep(edgeId),
      onBack: () => this.walkBack(),
      onRestart: () => this.walkRestart(),
      onExit: () => this.stop(),
    });
    this._settingsPanel = new SettingsPanel(
      document,
      this.messages,
      this._settings,
      this.localeOptions(),
      {
        onChange: (patch) => this.setSettings(patch),
        onReset: () => this.resetSettings(),
        onClose: () => this.setSettingsOpen(false),
      },
    );

    this._live = h(document, "p", "pq-live");
    this._live.setAttribute("role", "status");
    this._live.setAttribute("aria-live", "polite");
    this._live.setAttribute("aria-atomic", "true");
    this._live.setAttribute("aria-label", this.t("a11y.live"));

    this._stage.append(this._canvas, this._list, this._detail.element, this._settingsPanel.element);
    this.element.append(this._toolbar.element, this._diagnosticsBox, this._status, this._stage, this._live, this._walkBar.element);
    this._syncView();
    this.applyHostLanguage();

    this._canvas.addEventListener("click", (event) => this.onCanvasClick(event), { signal });
    this._canvas.addEventListener("pointerover", (event) => this.onPointerOver(event), { signal });
    this._canvas.addEventListener("pointerout", (event) => this.onPointerOut(event), { signal });
    this._canvas.addEventListener("pointerdown", (event) => this.onPointerDown(event), { signal });
    this._canvas.addEventListener("pointermove", (event) => this.onPointerMove(event), { signal });
    this._canvas.addEventListener("pointerup", (event) => this.onPointerUp(event), { signal });
    this._canvas.addEventListener("pointercancel", (event) => this.onPointerUp(event), { signal });
    this._canvas.addEventListener("wheel", (event) => this.onWheel(event), { passive: false, signal });
    this.element.addEventListener("keydown", (event) => this.onKeyDown(event), { signal });
    this.window.addEventListener("keydown", (event) => this.onGlobalKeyDown(event), { signal });
    this.element.addEventListener("focusin", (event) => this.onFocusIn(event), { signal });
    this.element.addEventListener("focusout", (event) => this.onFocusOut(event), { signal });
  }

  private localeOptions(): string[] {
    const values = new Set<string>([
      ...LOCALES,
      ...(this._options.locales ?? []),
      this._settings.locale,
    ]);
    return [...values];
  }

  private applyHostLanguage(): void {
    const code = normalizeLocale(this._settings.locale || this.messages.locale || "en");
    if (this._hostLang == null) this.element.setAttribute("lang", code);
    const dir =
      this._options.dir ??
      this._hostDir ??
      localeInfo[code]?.dir ??
      (normalizeLocale(this.messages.locale) === code ? this.messages.dir : "ltr");
    this.element.setAttribute("dir", dir);
  }

  /** The host name: an explicit title, the document title, else the UI label. */
  private updateHostLabel(): void {
    const label =
      this._options.title ?? this._doc.meta.title ?? this.messages.ui.treeLabel ?? "";
    if (label) this.element.setAttribute("aria-label", label);
    else this.element.removeAttribute("aria-label");
  }

  // ---- settings and messages -------------------------------------------

  private token(name: string): string {
    const view = this._document.defaultView;
    if (!view) return "";
    try {
      return view.getComputedStyle(this.element).getPropertyValue(name).trim();
    } catch {
      return "";
    }
  }

  /**
   * The theme name goes to `data-theme` as written. `pandaqi` and `neutral`
   * ship in the stylesheet; a host can add its own block for any other name,
   * and an unthemed name still gets the neutral tokens from `.pq-tree`.
   */
  private resolveTheme(theme: string): string {
    return theme.trim() || "neutral";
  }

  private resolveMotion(motion: MotionPreference): ResolvedMotion {
    if (motion === "full" || motion === "reduced" || motion === "none") return motion;
    try {
      return this.window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? "reduced"
        : "full";
    } catch {
      return "full";
    }
  }

  private writeNumeric(key: NumberSetting, value: number): void {
    this.element.style.setProperty(NUMBER_TOKENS[key], `${value}px`);
    this._inlineSettings.add(key);
  }

  private applySettingsAttributes(): void {
    this.element.setAttribute("data-theme", this.resolveTheme(this._settings.theme));
    this.element.setAttribute("data-direction", this._settings.direction);
    this.element.setAttribute("data-motion", this.resolveMotion(this._settings.motion));
    if (this.resolveMotion(this._settings.motion) !== "full") {
      this.element.removeAttribute("data-intro");
    }
    this.element.setAttribute("data-start", this.startId ?? "");
    if (!this.startId) this.element.removeAttribute("data-start");
    this._state.theme = this._settings.theme;
    this._state.direction = this._settings.direction;
    this._state.locale = this._settings.locale;
    this._state.motion = this.resolveMotion(this._settings.motion);
    this._toolbar?.setSettingsVisible(this._settingsVisible);
    this.applyHostLanguage();
  }

  private mergeCustomMessages(patch: Partial<Messages>): void {
    const current = this._customMessages ?? {};
    this._customMessages = {
      ...current,
      ...patch,
      codes: { ...current.codes, ...patch.codes },
      strings: { ...current.strings, ...patch.strings },
      ui: { ...getMessages(this._settings.locale).ui, ...current.ui, ...patch.ui },
    };
  }

  private reloadMessages(): void {
    const requested = this.localeFor(this._settings.locale);
    this._requestedLocale = requested;
    const loaded = this.localeReady(requested);
    if (!loaded) void this.loadLocaleMessages(requested);
    // Keep the previous table on screen while the next one loads. On the very
    // first load there is no table, so the empty state waits for its text.
    const table = loaded ? getMessages(requested) : this.messages;
    const merged = mergeMessages(table, this._customMessages);
    this.messages = { ...merged, locale: requested };
    this._settings.locale = requested;
    const pending = !loaded && Object.keys(table.strings).length === 0;
    this.element.toggleAttribute("data-i18n-pending", pending);
    this.applySettingsAttributes();
    this.updateHostLabel();
    this._toolbar?.setMessages(this.messages);
    this._settingsPanel.setMessages(this.messages);
    this._settingsPanel.setValues(this._settings);
    this._detail.setMessages(this.messages);
    this._walkBar.setMessages(this.messages);
    this._live.setAttribute("aria-label", this.t("a11y.live"));
    this.syncOutline();
    this.syncEmptyText();
    this.renderDiagnostics();
    this.updateSvgA11y();
    if (this._detail.isOpen && this._detail.nodeId) {
      const node = nodeById(this._doc, this._detail.nodeId);
      if (node) this.openDetail(node, this._detailPinned);
    }
    if (this._state.mode === "walk") this.renderWalk();
    this._renderState();
    this.emit("messages", { messages: this.messages });
  }

  /** Load one lazy table, then refresh the chrome if it is still wanted. */
  private async loadLocaleMessages(locale: string): Promise<void> {
    const token = ++this._messagesToken;
    await loadLocaleTable(locale);
    if (token !== this._messagesToken) return;
    if (normalizeLocale(this._settings.locale) !== normalizeLocale(locale)) return;
    // This updates the chrome and the accessible names, but it keeps the SVG
    // and its current selection, zoom and inspected edge in place.
    this.reloadMessages();
  }

  private settingsKey(): string {
    if (this._options.settingsKey) return this._options.settingsKey;
    return `doc-${hashDoc(this._fullDoc)}`;
  }

  private storageAvailable(): Storage | undefined {
    if (this._options.persist === false) return undefined;
    try {
      return this.window.localStorage;
    } catch {
      return undefined;
    }
  }

  private maybeLoadPersisted(): void {
    if (!this._settingsKey) this._settingsKey = this.settingsKey();
    if (this._loadedSettingsKey === this._settingsKey) return;
    this._loadedSettingsKey = this._settingsKey;
    const storage = this.storageAvailable();
    if (!storage) return;
    try {
      const raw = storage.getItem(`pq-gametrees:settings:${this._settingsKey}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<ViewSettings>;
      const next = this.sanitize({ ...this._settings, ...parsed });
      this._settings = next;
      for (const key of Object.keys(parsed) as (keyof ViewSettings)[]) {
        this._explicitSettings.add(key);
        if (key in NUMBER_TOKENS) this.writeNumeric(key as NumberSetting, next[key as NumberSetting]);
      }
      this._settingsPanel.setValues(this._settings);
    } catch {
      // A broken or unavailable storage entry never blocks the tree.
    }
  }

  private persist(): void {
    const storage = this.storageAvailable();
    if (!storage) return;
    try {
      storage.setItem(`pq-gametrees:settings:${this._settingsKey}`, JSON.stringify(this._settings));
    } catch {
      // Private mode or a full quota is not an error for the diagram.
    }
  }

  private clearPersisted(): void {
    const storage = this.storageAvailable();
    if (!storage) return;
    try {
      storage.removeItem(`pq-gametrees:settings:${this._settingsKey}`);
    } catch {
      // Ignore storage failures.
    }
  }

  // ---- document and layout ---------------------------------------------

  /** Adopt the front matter display hints until the host or the reader changes one. */
  private applyDocMeta(): void {
    const meta = this._doc.meta;
    const patch: Partial<ViewSettings> = {};
    if (this._options.theme === undefined && !this._explicitSettings.has("theme")) {
      patch.theme = meta.theme || this._defaults.theme;
    }
    if (this._options.direction === undefined && !this._explicitSettings.has("direction")) {
      patch.direction = isDirection(meta.direction) ? meta.direction : this._defaults.direction;
    }
    if (this._options.edgeStyle === undefined && !this._explicitSettings.has("edgeStyle")) {
      patch.edgeStyle = isEdgeStyle(meta.edgeStyle) ? meta.edgeStyle : this._defaults.edgeStyle;
    }
    if (this._options.motion === undefined && !this._explicitSettings.has("motion")) {
      const motion = meta.motion;
      patch.motion =
        motion === "auto" || motion === "full" || motion === "reduced" || motion === "none"
          ? motion
          : this._defaults.motion;
    }
    if (this._options.locale === undefined && !this._explicitSettings.has("locale")) {
      patch.locale = meta.locale || this._defaults.locale;
    }
    if (this._options.brief === undefined && !this._explicitSettings.has("detail")) {
      const hint = meta.brief;
      patch.detail =
        hint === "true" || (hint === "auto" && isLargeTree(this._fullDoc))
          ? "brief"
          : hint === "false" || hint === "full"
            ? "full"
            : this._defaults.detail;
    }
    if (this._options.loopbacks === undefined && !this._explicitSettings.has("loopbacks")) {
      patch.loopbacks =
        meta.loopbacks === "full"
          ? "full"
          : meta.loopbacks === "auto"
            ? "auto"
            : this._defaults.loopbacks;
    }
    if (!Object.keys(patch).length) return;
    const localeChanged = patch.locale !== undefined && patch.locale !== this._settings.locale;
    this._settings = this.sanitize({ ...this._settings, ...patch });
    if (localeChanged) this.reloadMessages();
    this._settingsPanel.setValues(this._settings);
  }

  private applyDoc(withEvent: boolean, mode: Mode = "read"): void {
    this._settingsKey = this.settingsKey();
    this._state.selected = null;
    this._state.path = [];
    this._state.walk = null;
    this._state.mode = mode;
    this._state.userZoomed = false;
    this._state.zoom = 1;
    this._state.pan = { x: 0, y: 0 };
    this._detail.close();
    this._walkBar.hide();
    this._toolbar?.setPlaying(false);
    this.element.setAttribute("data-start", this.startId ?? "");
    if (!this.startId) this.element.removeAttribute("data-start");
    this._title = undefined;
    this.updateHostLabel();
    this.draw(true);
    if (withEvent) this.emit("change", { doc: this._doc, diagnostics: this.diagnostics });
  }

  private layoutOptions(): {
    options: LayoutOptions;
    radius: number;
    signature: string;
    style: TextStyle;
  } {
    const computed = this._document.defaultView?.getComputedStyle(this.element);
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
      measure: this._measure,
      direction: this._settings.direction,
      edgeStyle: this._settings.edgeStyle,
      loopbacks: this._settings.loopbacks,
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
      shapeFor: (node) => node.shape ?? this.preset?.shapeFor?.(node.kind) ?? "rounded",
    };
    const options: LayoutOptions = {
      ...base,
      ...definedValues(this._layoutOptions),
      measure: this._measure,
      direction: this._settings.direction,
      edgeStyle: this._settings.edgeStyle,
      loopbacks: this._settings.loopbacks,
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

  private draw(fitAfter: boolean): void {
    if (this._destroyed) return;
    this.syncNarrow();
    const document = this._document;
    if (!this._doc.nodes.length) {
      this._svg?.remove();
      this._svg = undefined;
      this._viewport = undefined;
      this._layoutResult = undefined;
      this.showEmpty();
      this.syncOutline();
      this._renderState();
      this.renderDiagnostics();
      return;
    }
    this.clearEmpty();
    const { options, radius, signature, style } = this.layoutOptions();
    const result = runLayout(this._doc, options);
    this._layoutResult = result;
    const kinds = this.preset?.kinds ? Object.keys(this.preset.kinds) : ["action", "decision", "end"];
    const svg = renderSvg(this._doc, result, {
      title: this.titleText(),
      description: this._options.description,
      showStart: this._options.showStart,
      theme: this._settings.theme,
      messages: this.messages,
      document,
      textStyle: style,
      mediaGap: options.mediaGap,
      radius,
      kinds,
      shapes: this.preset?.shapes,
      icons: this.preset?.icons,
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
    this._svg?.remove();
    this._canvas.append(svg);
    this._svg = svg;
    this._viewport = viewport;
    this._metricSignature = signature;
    this.syncSvgSize();
    this.updateSvgA11y();
    this.syncOutline();
    this.renderDiagnostics();
    this._renderState();
    if (fitAfter) this.fit({ minScale: this._state.mode === "edit" ? ZOOM_MIN : FIT_MIN });
    else if (this._state.selected) this.centerOn(this._state.selected);
    else this.applyViewport();
    if (!this._introTimer && this._state.motion === "full") {
      this.element.setAttribute("data-intro", "");
      this._introTimer = this.window.setTimeout(() => {
        this.element.removeAttribute("data-intro");
        this._svg?.classList.remove("pq-draw-in");
      }, 700);
    }
    this.emit("render", { doc: this._doc });
  }

  private showEmpty(): void {
    if (this._empty) return;
    const document = this._document;
    const empty = h(document, "div", "pq-empty-state");
    empty.append(
      h(document, "h2", "", this.t("empty.title")),
      h(document, "p", "", this.t("empty.body")),
    );
    empty.classList.add("pq-empty");
    this._canvas.append(empty);
    this._empty = empty;
    this._list.replaceChildren();
  }

  private clearEmpty(): void {
    this._empty?.remove();
    this._empty = undefined;
  }

  private syncOutline(): void {
    this._list.replaceChildren();
    if (!this._doc.nodes.length) {
      this._outline = undefined;
      return;
    }
    this._outline = createOutline(this._document, this._doc, this.messages, (id) => {
      this.select(id);
    });
    this._list.append(this._outline);
    this._syncView();
  }

  private renderDiagnostics(): void {
    const errors = this.errors;
    this._diagnosticsBox.replaceChildren();
    if (!errors.length || this._silentErrors) {
      this._diagnosticsBox.hidden = true;
      return;
    }
    this._diagnosticsBox.hidden = false;
    this._diagnosticsBox.append(
      h(this._document, "p", "pq-diagnostics-title", this.t("diagnostics.title")),
      h(this._document, "p", "", this.t("error.parse", { count: errors.length })),
    );
    const list = h(this._document, "ul", "pq-diagnostics-list");
    for (const error of errors.slice(0, 3)) {
      list.append(
        h(
          this._document,
          "li",
          "",
          `${error.line}:${error.column} ${formatDiagnostic(error, this.messages)}`,
        ),
      );
    }
    if (errors.length > 3) {
      list.append(
        h(
          this._document,
          "li",
          "pq-muted",
          this.t("diagnostics.more", { count: errors.length - 3 }),
        ),
      );
    }
    this._diagnosticsBox.append(list);
  }

  private updateSvgA11y(): void {
    if (!this._svg) return;
    const title = this.titleText();
    const treeLabel = title
      ? this.t("a11y.tree", { title, count: this._doc.nodes.length })
      : "";
    if (treeLabel) this._svg.setAttribute("aria-label", treeLabel);
    else this._svg.removeAttribute("aria-label");
    const titleElement = this._svg.querySelector("title");
    if (titleElement) titleElement.textContent = title;
    for (const element of this._svg.querySelectorAll<NodeElement>(".pq-node")) {
      const id = element.dataset.nodeId;
      const node = id ? nodeById(this._doc, id) : undefined;
      if (!node) continue;
      const label = nodeAriaLabel(
        this.messages,
        node,
        visibleOutgoing(this._doc, node.id).length,
      );
      if (label) element.setAttribute("aria-label", label);
    }
    for (const element of this._svg.querySelectorAll<SVGGElement>(".pq-edge-label")) {
      const id = element.dataset.edgeLabelTo;
      const node = id ? nodeById(this._doc, id) : undefined;
      if (!node) continue;
      const text = element.querySelector(".pq-edge-label-text")?.textContent ?? "";
      const label = edgeAriaLabel(this.messages, node, text);
      if (label) element.setAttribute("aria-label", label);
    }
  }

  /** Fill the empty state again when its table arrives. */
  private syncEmptyText(): void {
    if (!this._empty) return;
    const title = this._empty.querySelector("h2");
    const body = this._empty.querySelector("p");
    if (title) title.textContent = this.t("empty.title");
    if (body) body.textContent = this.t("empty.body");
  }

  // ---- view state -------------------------------------------------------

  private _title?: string;

  private titleText(): string {
    return (
      this._title ??
      this._options.title ??
      this._doc.meta.title ??
      this.messages.ui.treeLabel ??
      ""
    );
  }

  private _renderState(): void {
    this.element.dataset.mode = this._state.mode;
    this.element.dataset.view = this._state.view;
    this.element.dataset.motion = this._state.motion;
    this._toolbar?.setView(this._state.view);
    this._toolbar?.setPlaying(this._state.mode === "walk");
    this._toolbar?.setFullscreen(this._fullscreen);
    this._toolbar?.setSettingsOpen(this._state.settingsOpen);
    const path = this._state.path;
    const pathSet = new Set(path);
    const pathEdges = new Set<string>();
    for (let index = 1; index < path.length; index++) {
      pathEdges.add(`${path[index - 1]}\u0000${path[index]}`);
    }
    const walk = this._state.walk;
    const choices = new Set<string>();
    const choiceNodes = new Set<string>();
    if (walk) {
      for (const edge of visibleOutgoing(this._doc, walk.current)) {
        choices.add(edge.id);
        choiceNodes.add(edge.to);
      }
    }
    const focusId = this._state.selected ?? walk?.current ?? this.startId;
    for (const element of this._svg?.querySelectorAll<NodeElement>(".pq-node") ?? []) {
      const id = element.dataset.nodeId ?? "";
      const isPath = pathSet.has(id);
      const isChoice = choiceNodes.has(id);
      const dim = path.length > 0 && !isPath && !isChoice;
      element.classList.toggle("is-selected", this._state.selected === id);
      element.classList.toggle("is-path", isPath);
      element.classList.toggle("is-dim", dim);
      element.classList.toggle("is-hover", this._hoverId === id);
      element.classList.toggle("is-current", walk?.current === id);
      element.classList.toggle("is-choice", isChoice);
      element.setAttribute("aria-pressed", String(this._state.selected === id));
      element.setAttribute("tabindex", id === focusId ? "0" : "-1");
    }
    for (const element of this._svg?.querySelectorAll<SVGGElement>(".pq-edge") ?? []) {
      const from = element.dataset.edgeFrom ?? "";
      const to = element.dataset.edgeTo ?? "";
      const id = element.dataset.edgeId ?? "";
      const isPath = pathEdges.has(`${from}\u0000${to}`);
      const isChoice = choices.has(id);
      element.classList.toggle("is-path", isPath);
      element.classList.toggle("is-choice", isChoice);
      element.classList.toggle("is-dim", path.length > 0 && !isPath && !isChoice);
    }
    this._stage.classList.toggle("has-detail", this._detail.isOpen && this._detailPinned);
    this._detail.element.classList.toggle("is-preview", this._detail.isOpen && !this._detailPinned);
    for (const row of this._outline?.querySelectorAll<HTMLElement>("[data-node-id]") ?? []) {
      const selected = row.dataset.nodeId === this._state.selected;
      row.classList.toggle("is-selected", selected);
      if (selected) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    }
  }

  private _syncView(): void {
    this.element.dataset.view = this._state.view;
    const list = this._state.view === "list";
    this._canvas.inert = list;
    this._list.inert = !list;
    this._canvas.setAttribute("aria-hidden", String(list));
    this._list.setAttribute("aria-hidden", String(!list));
    this._toolbar?.setView(this._state.view);
  }

  private _focusCurrentView(): void {
    this.window.requestAnimationFrame(() => {
      if (this._state.view === "list") {
        const id = this._state.selected ?? this.startId;
        const row = id
          ? this._outline?.querySelector<HTMLElement>(`[data-node-id="${this.cssEscape(id)}"]`)
          : undefined;
        row?.focus();
      } else {
        const id = this._state.selected ?? this.startId;
        if (id) this.nodeElement(id)?.focus({ preventScroll: true });
      }
    });
  }

  private setSettingsOpen(open: boolean): void {
    this._state.settingsOpen = open;
    this._settingsPanel.element.toggleAttribute("hidden", !open);
    if (open) this._settingsPanel.open();
    else this._settingsPanel.close();
    this._toolbar?.setSettingsOpen(open);
    if (open) {
      this.window.requestAnimationFrame(() => {
        this._settingsPanel.element.querySelector<HTMLElement>("select")?.focus();
      });
    } else {
      this._toolbar?.element
        .querySelector<HTMLButtonElement>('[data-action="settings"]')
        ?.focus();
    }
  }

  // ---- pointer, pan and zoom -------------------------------------------

  private canvasWidth(): number {
    return Math.max(1, this._canvas.clientWidth || this.element.clientWidth || 800);
  }

  private canvasHeight(): number {
    return Math.max(1, this._canvas.clientHeight || 560);
  }

  private syncSvgSize(): void {
    if (!this._svg) return;
    const width = this.canvasWidth();
    const height = this.canvasHeight();
    this._svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    this._svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  }

  private applyViewport(smooth = false): void {
    if (!this._viewport || !this._layoutResult) return;
    const { x, y } = this._layoutResult.bounds;
    const { zoom, pan } = this._state;
    this._viewport.setAttribute(
      "transform",
      `translate(${pan.x} ${pan.y}) scale(${zoom}) translate(${-x} ${-y})`,
    );
    if (smooth && this._state.motion === "full") {
      this._viewport.classList.add("is-smooth");
      if (this._smoothTimer) this.window.clearTimeout(this._smoothTimer);
      this._smoothTimer = this.window.setTimeout(() => {
        this._viewport?.classList.remove("is-smooth");
      }, 420);
    }
  }

  private centerOn(id: NodeId, smooth = false): void {
    const box = this._layoutResult?.boxes.get(id);
    if (!box || !this._layoutResult) return;
    const bounds = this._layoutResult.bounds;
    const zoom = this._state.zoom;
    this._state.pan = {
      x: this.canvasWidth() / 2 - (box.x + box.w / 2 - bounds.x) * zoom,
      y: this.canvasHeight() / 2 - (box.y + box.h / 2 - bounds.y) * zoom,
    };
    this.applyViewport(smooth);
  }

  private zoomBy(factor: number, anchor?: { x: number; y: number }): void {
    if (!this._layoutResult) return;
    const nextZoom = clamp(this._state.zoom * factor, ZOOM_MIN, ZOOM_MAX);
    if (nextZoom === this._state.zoom) return;
    const point = anchor ?? { x: this.canvasWidth() / 2, y: this.canvasHeight() / 2 };
    const bounds = this._layoutResult.bounds;
    const graphX = (point.x - this._state.pan.x) / this._state.zoom + bounds.x;
    const graphY = (point.y - this._state.pan.y) / this._state.zoom + bounds.y;
    this._state.pan = {
      x: point.x - (graphX - bounds.x) * nextZoom,
      y: point.y - (graphY - bounds.y) * nextZoom,
    };
    this._state.zoom = nextZoom;
    this._state.userZoomed = true;
    this.applyViewport();
  }

  private onWheel(event: WheelEvent): void {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    const rect = this._canvas.getBoundingClientRect();
    this.zoomBy(Math.exp(-event.deltaY * 0.0015), {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  private onPointerDown(event: PointerEvent): void {
    const target = event.target as Element | null;
    if (
      target?.closest(
        ".pq-node, .pq-edge, .pq-edge-label, .pq-detail, .pq-settings, .pq-walk, .pq-toolbar",
      )
    ) {
      // A line must keep its own click target: panning here captures the
      // pointer and turns a line click into a canvas click.
      return;
    }
    if (event.pointerType === "touch") {
      this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (this._pointers.size === 2 && this._fullscreen) {
        const [a, b] = [...this._pointers.values()];
        const rect = this._canvas.getBoundingClientRect();
        this._pinch = {
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          zoom: this._state.zoom,
          panX: this._state.pan.x,
          panY: this._state.pan.y,
          centerX: (a.x + b.x) / 2 - rect.left,
          centerY: (a.y + b.y) / 2 - rect.top,
        };
        this._drag = undefined;
        return;
      }
      if (!this._fullscreen) return;
    }
    if (event.button !== 0 && event.pointerType === "mouse") return;
    this._suppressClick = false;
    this._drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      panX: this._state.pan.x,
      panY: this._state.pan.y,
      moved: false,
    };
    this._canvas.setPointerCapture?.(event.pointerId);
    this._canvas.classList.add("is-panning");
    event.preventDefault();
  }

  private onPointerMove(event: PointerEvent): void {
    if (this._pointers.has(event.pointerId)) {
      this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (this._pinch && this._pointers.size >= 2 && this._layoutResult) {
      const [a, b] = [...this._pointers.values()];
      const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const zoom = clamp(
        this._pinch.zoom * (distance / Math.max(1, this._pinch.distance)),
        ZOOM_MIN,
        ZOOM_MAX,
      );
      const rect = this._canvas.getBoundingClientRect();
      const centerX = (a.x + b.x) / 2 - rect.left;
      const centerY = (a.y + b.y) / 2 - rect.top;
      const bounds = this._layoutResult.bounds;
      const graphX = (this._pinch.centerX - this._pinch.panX) / this._pinch.zoom + bounds.x;
      const graphY = (this._pinch.centerY - this._pinch.panY) / this._pinch.zoom + bounds.y;
      this._state.zoom = zoom;
      this._state.pan = {
        x: centerX - (graphX - bounds.x) * zoom,
        y: centerY - (graphY - bounds.y) * zoom,
      };
      this._state.userZoomed = true;
      this.applyViewport();
      event.preventDefault();
      return;
    }
    if (!this._drag || this._drag.id !== event.pointerId) return;
    const dx = event.clientX - this._drag.x;
    const dy = event.clientY - this._drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) this._drag.moved = true;
    this._state.pan = { x: this._drag.panX + dx, y: this._drag.panY + dy };
    this._state.userZoomed = true;
    this.applyViewport();
    event.preventDefault();
  }

  private onPointerUp(event: PointerEvent): void {
    this._pointers.delete(event.pointerId);
    if (this._pinch && this._pointers.size < 2) this._pinch = undefined;
    if (this._drag?.id !== event.pointerId) return;
    this._canvas.releasePointerCapture?.(event.pointerId);
    this._canvas.classList.remove("is-panning");
    if (this._drag.moved) {
      this._suppressClick = true;
      this.window.setTimeout(() => {
        this._suppressClick = false;
      }, 0);
    }
    this._drag = undefined;
  }

  private onCanvasClick(event: MouseEvent): void {
    if (this._suppressClick) return;
    const target = event.target as Element | null;
    if (target?.closest(".pq-detail, .pq-settings, .pq-walk, .pq-toolbar")) return;
    const node = target?.closest<NodeElement>(".pq-node");
    if (node?.dataset.nodeId) {
      this.activateNode(node.dataset.nodeId);
      return;
    }
    const label = target?.closest<SVGGElement>(".pq-edge-label");
    if (label?.dataset.edgeLabelTo) {
      this.select(label.dataset.edgeLabelTo);
      this.centerOn(label.dataset.edgeLabelTo);
      return;
    }
    const edge = target?.closest<SVGGElement>(".pq-edge");
    if (edge && this._state.mode === "read") {
      this.inspectEdge(edge);
      return;
    }
    if (target?.closest(".pq-node, .pq-edge-label")) return;
    this._inspectedEdge?.classList.remove("is-inspected");
    this._inspectedEdge = undefined;
    this.closeDetail(false);
    this.select(null);
    this._detailPinned = false;
  }

  /** Read mode: click a line to inspect the link between its two nodes. */
  private inspectEdge(group: SVGGElement): void {
    const fromId = group.dataset.edgeFrom;
    const toId = group.dataset.edgeTo;
    const from = fromId ? nodeById(this._doc, fromId) : undefined;
    const to = toId ? nodeById(this._doc, toId) : undefined;
    if (!from || !to) return;
    this._inspectedEdge?.classList.remove("is-inspected");
    this._inspectedEdge = group;
    group.classList.add("is-inspected");
    const edge = this._doc.edges.find((candidate) => candidate.from === from.id && candidate.to === to.id);
    const label = edge?.label ? `${edge.label}: ` : "";
    this.showNotice(`${label}${from.text} → ${to.text}`);
  }

  private activateNode(id: NodeId): void {
    if (this._state.mode === "walk") {
      const current = this._state.walk?.current;
      if (!current) return;
      if (current === id) {
        // Enter on the current node advances when there is no choice to make.
        const choices = visibleOutgoing(this._doc, current);
        if (choices.length === 1) this.walkStep(choices[0].id);
        return;
      }
      const edge = visibleOutgoing(this._doc, current).find((candidate) => candidate.to === id);
      // A walk only moves through an outgoing choice. Never replace its path.
      if (edge) this.walkStep(edge.id);
      return;
    }
    this.select(id);
    const node = nodeById(this._doc, id);
    if (node) {
      this.emit("nodeclick", { node });
      this._options.onNodeClick?.(node);
    }
  }

  private onPointerOver(event: PointerEvent): void {
    if (this._state.mode !== "read") return;
    const target = (event.target as Element | null)?.closest<NodeElement>(".pq-node");
    const id = target?.dataset.nodeId;
    if (!id || id === this._hoverId) return;
    this.setHover(id);
  }

  private onPointerOut(event: PointerEvent): void {
    const target = (event.target as Element | null)?.closest<NodeElement>(".pq-node");
    if (!target) return;
    const next = (event.relatedTarget as Element | null)?.closest<NodeElement>(".pq-node");
    if (next === target) return;
    this.setHover(null);
  }

  private onFocusIn(event: FocusEvent): void {
    if (this._state.mode !== "read") return;
    const target = (event.target as Element | null)?.closest<NodeElement>(".pq-node");
    const id = target?.dataset.nodeId;
    if (id) this.setHover(id);
  }

  private onFocusOut(event: FocusEvent): void {
    const target = (event.target as Element | null)?.closest<NodeElement>(".pq-node");
    if (!target) return;
    const next = event.relatedTarget as Node | null;
    if (next && (target.contains(next) || this._detail.element.contains(next))) return;
    this.setHover(null);
  }

  private setHover(id: NodeId | null): void {
    // Closing a pinned card under the pointer causes a layout shift and a new
    // pointerover. Do not turn that into an immediate preview.
    if (id && Date.now() < this._hoverSuppressedUntil) id = null;
    this._hoverId = id;
    for (const element of this._svg?.querySelectorAll<NodeElement>(".pq-node") ?? []) {
      element.classList.toggle("is-hover", element.dataset.nodeId === id);
    }
    if (!id) {
      if (!this._detailPinned) this.closeDetail(false);
      return;
    }
    const node = nodeById(this._doc, id);
    if (node && !this._detailPinned) this.openDetail(node, false);
  }

  // ---- keyboard ---------------------------------------------------------

  private onKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;
    const target = event.target as Element | null;
    if (isTextField(target)) {
      if (event.key === "Escape" && target?.closest(".pq-settings")) {
        this.setSettingsOpen(false);
      }
      return;
    }
    if (target?.closest(".pq-toolbar")) return;
    if (event.key === "Escape") {
      if (this._state.settingsOpen) {
        this.setSettingsOpen(false);
        event.preventDefault();
      } else if (this._detail.isOpen) {
        this.closeDetail(true);
        event.preventDefault();
      } else if (this._state.selected && this._state.mode === "read") {
        this.select(null);
        event.preventDefault();
      } else if (this._fullscreen) {
        this.toggleFullscreen();
        event.preventDefault();
      }
      return;
    }
    const nodeElement = target?.closest<NodeElement>(".pq-node");
    if (nodeElement?.dataset.nodeId) {
      const id = nodeElement.dataset.nodeId;
      const arrows: Record<string, Direction> = {
        ArrowDown: "down",
        ArrowUp: "up",
        ArrowLeft: "left",
        ArrowRight: "right",
      };
      const direction = arrows[event.key];
      if (direction) {
        event.preventDefault();
        this.navigate(id, direction);
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        if (this.startId) this.focusNode(this.startId);
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.activateNode(id);
        return;
      }
    }
    if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      this.rotate();
      return;
    }
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      this.zoomBy(1.25);
      return;
    }
    if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      this.zoomBy(0.8);
      return;
    }
    if (event.key === "0") {
      event.preventDefault();
      this.fit({ minScale: ZOOM_MIN });
    }
  }

  /** Escape also works when focus stayed on the page body after a pointer click. */
  private onGlobalKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.key !== "Escape") return;
    if (isTextField(event.target)) return;
    if (this._detail.isOpen) {
      this.closeDetail(true);
      event.preventDefault();
    } else if (this._state.selected && this._state.mode === "read") {
      this.select(null);
      event.preventDefault();
    } else if (this._fullscreen) {
      this.toggleFullscreen();
      event.preventDefault();
    }
  }

  private navigate(from: NodeId, direction: Direction): void {
    if (!this._layoutResult) return;
    const boxes = this._layoutResult.boxes;
    const current = boxes.get(from);
    if (!current) return;
    const bounds = this._layoutResult.bounds;
    const center = (box: { x: number; y: number; w: number; h: number }) => ({
      x: box.x + box.w / 2 - bounds.x,
      y: box.y + box.h / 2 - bounds.y,
    });
    const origin = center(current);
    const wanted = {
      down: { x: 0, y: 1 },
      up: { x: 0, y: -1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    }[direction];
    let best: { id: NodeId; score: number } | undefined;
    for (const [id, box] of boxes) {
      if (id === from) continue;
      const point = center(box);
      const dx = point.x - origin.x;
      const dy = point.y - origin.y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const dot = (dx * wanted.x + dy * wanted.y) / length;
      if (dot < 0.5) continue;
      const score = length + (1 - dot) * 120;
      if (!best || score < best.score) best = { id, score };
    }
    if (best) this.focusNode(best.id);
  }

  // ---- toolbar and walk -------------------------------------------------

  private onToolbar(action: ToolbarAction): void {
    switch (action) {
      case "view-tree":
        this.setView("tree");
        break;
      case "view-list":
        this.setView("list");
        break;
      case "fit":
        this.fit({ minScale: ZOOM_MIN });
        break;
      case "zoom-in":
        this.zoomBy(1.25);
        break;
      case "zoom-out":
        this.zoomBy(0.8);
        break;
      case "rotate":
        this.rotate();
        break;
      case "fullscreen":
        this.toggleFullscreen();
        break;
      case "settings":
        this.setSettingsOpen(!this._state.settingsOpen);
        break;
      case "play":
        if (this._state.mode === "walk") this.stop();
        else this.play();
        break;
      case "stop":
        this.stop();
        break;
      case "print":
        this.print();
        break;
    }
  }

  private rotate(): void {
    this.setSettings({ direction: nextDirection(this._state.direction) });
  }

  private toggleFullscreen(): void {
    this._fullscreen = !this._fullscreen;
    this.element.classList.toggle("pq-fullscreen", this._fullscreen);
    this.element.toggleAttribute("data-fullscreen", this._fullscreen);
    this._toolbar?.setFullscreen(this._fullscreen);
    if (this._fullscreen) {
      this._canvas.focus?.({ preventScroll: true });
      this.window.requestAnimationFrame(() => this.fit({ minScale: ZOOM_MIN }));
    } else {
      this.fit({ minScale: ZOOM_MIN });
    }
  }

  private renderWalk(): void {
    const walk = this._state.walk;
    if (this._state.mode !== "walk" || !walk) {
      this._walkBar.hide();
      return;
    }
    const node = nodeById(this._doc, walk.current);
    if (!node) {
      this._walkBar.hide();
      return;
    }
    this._walkBar.show(node, this._doc, walk.history.length);
    this._walkBar.element.hidden = false;
  }

  private walkStep(edgeId: string): void {
    const walk = this._state.walk;
    if (!walk || this._state.mode !== "walk") return;
    const edge = visibleOutgoing(this._doc, walk.current).find((candidate) => candidate.id === edgeId);
    if (!edge) return;
    const target = nodeById(this._doc, edge.to);
    if (!target) return;
    walk.history.push(walk.current);
    walk.current = target.id;
    this._state.path.push(target.id);
    this._state.selected = target.id;
    this._detail.close();
    this._detailPinned = false;
    this.renderWalk();
    this._renderState();
    this.centerOn(target.id, true);
    this.announce(this.t("walk.announce", { text: plainText(target.text) || target.id }));
    this.emit("walkstep", { node: target, edge, path: [...this._state.path] });
    if (!visibleOutgoing(this._doc, target.id).length) {
      this.announce(
        this.t("walk.finished", { text: plainText(target.text) || target.id }),
      );
      this.emit("walkend", { node: target, path: [...this._state.path] });
    }
  }

  private walkBack(): void {
    const walk = this._state.walk;
    if (!walk || !walk.history.length) return;
    const previous = walk.history.pop()!;
    walk.current = previous;
    this._state.path.pop();
    this._state.selected = previous;
    this._detail.close();
    this._detailPinned = false;
    this.renderWalk();
    this._renderState();
    this.centerOn(previous, true);
    const node = nodeById(this._doc, previous);
    if (node) this.announce(this.t("walk.announce", { text: plainText(node.text) || node.id }));
  }

  private walkRestart(): void {
    const walk = this._state.walk;
    if (!walk) return;
    const start = this._walkStartId ?? this.startId;
    if (!start) return;
    walk.current = start;
    walk.history = [];
    this._state.selected = start;
    this._state.path = [start];
    this.renderWalk();
    this._renderState();
    this.centerOn(start, true);
    const node = nodeById(this._doc, start);
    if (node) this.announce(this.t("walk.announce", { text: plainText(node.text) || node.id }));
  }

  // ---- detail, events and export ---------------------------------------

  private openDetail(node: GraphNode, pinned: boolean): void {
    this._detailPinned = pinned;
    this._detail.element.classList.toggle("is-preview", !pinned);
    this._detail.setMessages(this.messages);
    this._detail.open(
      node,
      this._doc,
      this.getRule(node.id),
      this.hasWalk,
      pinned ? this._state.path : [],
    );
    this._stage.classList.toggle("has-detail", pinned);
  }

  private closeDetail(returnFocus: boolean): void {
    const id = this._detail.nodeId ?? this._state.selected;
    const wasPinned = this._detailPinned;
    this._detailPinned = false;
    if (wasPinned) this._hoverSuppressedUntil = Date.now() + 400;
    this._detail.close();
    this._stage.classList.remove("has-detail");
    if (returnFocus && id) {
      const target = this.nodeElement(id);
      if (target) target.focus({ preventScroll: true });
    }
  }

  private emit<K extends DiagramEventName>(name: K, data: DiagramEventMap[K]): void {
    const listeners = this._listeners.get(name);
    if (listeners) for (const listener of listeners) listener(data as never);
  }

  private announce(text: string): void {
    this._live.textContent = "";
    this.window.requestAnimationFrame(() => {
      this._live.textContent = text;
    });
  }

  private surfaceColor(): string {
    const value = this.token("--pq-tree-surface").trim();
    return value || "#ffffff";
  }

  private temporaryFullView(): () => void {
    if (!this._svg || !this._layoutResult) return () => undefined;
    const svg = this._svg;
    const viewport = this._viewport;
    const viewBox = svg.getAttribute("viewBox");
    const transform = viewport?.getAttribute("transform") ?? null;
    const bounds = this._layoutResult.bounds;
    viewport?.removeAttribute("transform");
    svg.setAttribute("viewBox", `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`);
    return () => {
      if (viewBox) svg.setAttribute("viewBox", viewBox);
      if (transform !== null) viewport?.setAttribute("transform", transform);
      else viewport?.removeAttribute("transform");
    };
  }

  private nodeElement(id: NodeId): NodeElement | null {
    if (!this._svg) return null;
    for (const element of this._svg.querySelectorAll<NodeElement>(".pq-node")) {
      if (element.dataset.nodeId === id) return element;
    }
    return null;
  }

  private cssEscape(value: string): string {
    const escape = (globalThis as { CSS?: { escape?: (input: string) => string } }).CSS?.escape;
    return escape ? escape(value) : value.replace(/["\\]/g, "\\$&");
  }

  private syncNarrow(): void {
    const width = this.element.clientWidth;
    this.element.toggleAttribute("data-narrow", width > 0 && width < 520);
  }

  private applyResize(): void {
    if (this._destroyed) return;
    this.syncNarrow();
    const { signature } = this.layoutOptions();
    if (signature !== this._metricSignature) {
      this.draw(!this._state.userZoomed);
      return;
    }
    this.syncSvgSize();
    if (!this._state.userZoomed) {
      this.fit({ minScale: this._state.mode === "edit" ? ZOOM_MIN : FIT_MIN });
    } else {
      this.applyViewport();
    }
  }

  private afterResize(): void {
    this.window.requestAnimationFrame(() => this.applyResize());
  }

  private observe(): void {
    const view = this._document.defaultView;
    const Observer = view?.ResizeObserver;
    if (Observer) {
      this._observer = new Observer(() => this.applyResize());
      this._observer.observe(this.element);
      this._canvasObserver = new Observer(() => {
        if (this._destroyed) return;
        this.syncSvgSize();
        if (!this._state.userZoomed) this.fit({ minScale: FIT_MIN });
        else this.applyViewport();
      });
      this._canvasObserver.observe(this._canvas);
    } else {
      this._windowResize = () => this.applyResize();
      this.window.addEventListener("resize", this._windowResize);
    }
  }

  private observeMotion(): void {
    try {
      this._motionQuery = this.window.matchMedia?.("(prefers-reduced-motion: reduce)");
      if (!this._motionQuery) return;
      this._motionListener = () => {
        if (this._settings.motion !== "auto" || this._destroyed) return;
        this.applySettingsAttributes();
        if (this._state.motion !== "full") {
          this.element.removeAttribute("data-intro");
        }
      };
      this._motionQuery.addEventListener("change", this._motionListener);
    } catch {
      this._motionQuery = undefined;
    }
  }

  private createMeasure(): Measure {
    const document = this.element.ownerDocument;
    let context: CanvasRenderingContext2D | null = null;
    try {
      const canvas = document.createElement("canvas");
      if (typeof canvas.getContext === "function") {
        context = canvas.getContext("2d") as CanvasRenderingContext2D | null;
      }
    } catch {
      context = null;
    }
    if (!context) {
      return (text, style) =>
        estimateTextWidth(text, style.fontSize) * (style.fontWeight >= 600 ? 1.08 : 1);
    }
    const cache = this._measureCache;
    return (text, style) => {
      if (!text) return 0;
      const key = `${style.fontFamily}|${style.fontSize}|${style.fontWeight}|${text}`;
      const cached = cache.get(key);
      if (cached !== undefined) return cached;
      context.font = `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;
      const width = context.measureText(text).width;
      if (cache.size > 4000) cache.clear();
      cache.set(key, width);
      return width;
    };
  }

  private rewriteOnFontLoad(): void {
    const document = this._document as Document & { fonts?: { ready?: Promise<unknown> } };
    const ready = document.fonts?.ready;
    if (!ready || typeof ready.then !== "function") return;
    ready
      .then(() => {
        if (this._destroyed) return;
        this._measureCache.clear();
        this.draw(!this._state.userZoomed);
      })
      .catch(() => undefined);
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.messages, key, params);
  }
}
