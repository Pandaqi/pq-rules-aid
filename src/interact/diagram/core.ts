import type {
  Diagnostic,
  Direction,
  GraphDoc,
  NodeId,
} from "../../model/types";
import { DIRECTIONS, emptyDoc } from "../../model/types";
import type {
  LayoutOptions,
  LayoutResult,
  Measure,
} from "../../layout/contract";
import type { Messages } from "../../i18n/types";
import { matchLocale, resolveLocale, translate } from "../../i18n/translate";
import { normalizeLocale } from "../../i18n/direction";
import { localeInfo } from "../../i18n/registry";
import { estimateTextWidth } from "../../render";
import type { Toolbar } from "../toolbar";
import type { SettingsPanel } from "../settings-panel";
import type { DetailCard } from "../detail";
import type { WalkBar } from "../walk";
import type {
  DiagramEventMap,
  DiagramEventName,
  DiagramPresetLike,
  InteractionState,
  Mode,
  ViewKind,
  ViewOptions,
  ViewSettings,
} from "../types";

export const ZOOM_MIN = 0.2;
// Auto-fit keeps wide trees readable and lets the reader pan. The fit button
// still shows the whole tree.
export const FIT_MIN = 0.6;
export const ZOOM_MAX = 3;

export const NUMBER_TOKENS = {
  fontSize: "--pq-tree-font-size",
  maxNodeWidth: "--pq-tree-max-node-width",
  rankGap: "--pq-tree-rank-gap",
  siblingGap: "--pq-tree-sibling-gap",
  padding: "--pq-tree-padding",
} as const;

export type NumberSetting = keyof typeof NUMBER_TOKENS;
export type NodeElement = SVGGElement;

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

export interface DragState {
  id: number;
  x: number;
  y: number;
  panX: number;
  panY: number;
  moved: boolean;
}

export interface PinchState {
  distance: number;
  zoom: number;
  panX: number;
  panY: number;
  centerX: number;
  centerY: number;
}

/** Calls that would otherwise make two feature modules import each other. */
export interface DiagramHooks {
  selectNode(id: NodeId): void;
  reloadMessages(): void;
  onLocaleChange(locale: string): void;
}

/**
 * One mutable object for the diagram's state and chrome. Feature modules take
 * this object explicitly, so no module needs to reach into a class instance.
 */
export interface DiagramCore {
  element: HTMLElement;
  document: Document;
  options: ViewOptions;
  preset?: DiagramPresetLike;

  doc: GraphDoc;
  fullDoc: GraphDoc;
  diagnostics: Diagnostic[];
  layoutResult?: LayoutResult;
  svg?: SVGSVGElement;
  viewport?: SVGGElement;

  observer?: ResizeObserver;
  canvasObserver?: ResizeObserver;
  windowResize?: () => void;
  metricSignature: string;
  measureCache: Map<string, number>;
  measure: Measure;
  layoutOptions: Partial<Omit<LayoutOptions, "measure">>;

  messages: Messages;
  customMessages?: Partial<Messages>;
  hostLang?: string;
  hostDir?: string;
  requestedLocale: string;
  messagesToken: number;
  messagesUnsubscribe?: () => void;
  /** A step from a link, applied when the first real document arrives. */
  initialStep?: NodeId;
  initialStepDone: boolean;

  settings: ViewSettings;
  defaults: ViewSettings;
  state: InteractionState;
  modeRequest: Mode;
  inlineSettings: Set<NumberSetting>;
  settingsKey: string;
  loadedSettingsKey: string;
  explicitSettings: Set<keyof ViewSettings>;

  destroyed: boolean;
  fullscreen: boolean;
  detailPinned: boolean;
  hoverId: NodeId | null;
  hoverSuppressedUntil: number;
  ruleBindings: Map<NodeId, string>;
  listeners: Map<DiagramEventName, Set<(data: never) => void>>;
  abort: AbortController;

  stage: HTMLDivElement;
  canvas: HTMLDivElement;
  list: HTMLDivElement;
  outline?: HTMLElement;
  live: HTMLParagraphElement;
  inspectedEdge?: SVGGElement;
  status: HTMLDivElement;
  diagnosticsBox: HTMLDivElement;
  empty?: HTMLElement;
  toolbar?: Toolbar;
  settingsPanel: SettingsPanel;
  detail: DetailCard;
  walkBar: WalkBar;

  walkStartId?: NodeId;
  motionQuery?: MediaQueryList;
  motionListener?: () => void;
  introTimer?: number;
  smoothTimer?: number;
  ruleTimer?: number;
  drag?: DragState;
  suppressClick: boolean;
  pointers: Map<number, { x: number; y: number }>;
  pinch?: PinchState;
  toolbarVisible: boolean;
  settingsVisible: boolean;
  silentErrors: boolean;
  title?: string;

  hooks: DiagramHooks;
}

/** Stand-ins for chrome that the constructor replaces before the first draw. */
const pending = <T>(): T => undefined as unknown as T;

export function createCore(element: HTMLElement, options: ViewOptions): DiagramCore {
  const document = element.ownerDocument;
  const doc = options.doc ?? emptyDoc();
  const measureCache = new Map<string, number>();
  const mode = options.mode === "walk" ? "walk" : options.mode === "edit" ? "edit" : "read";
  return {
    element,
    document,
    options,
    preset: options.preset,
    doc,
    fullDoc: doc,
    diagnostics: [],
    metricSignature: "",
    measureCache,
    measure: options.measure ?? createMeasure(document, measureCache),
    layoutOptions: options.layout ?? {},
    messages: { locale: "en", dir: "ltr", strings: {}, ui: {}, codes: {} } as Messages,
    requestedLocale: "en",
    messagesToken: 0,
    initialStep: options.step,
    initialStepDone: false,
    settings: pending<ViewSettings>(),
    defaults: pending<ViewSettings>(),
    state: pending<InteractionState>(),
    modeRequest: mode,
    inlineSettings: new Set(),
    settingsKey: "",
    loadedSettingsKey: "",
    explicitSettings: new Set(),
    destroyed: false,
    fullscreen: false,
    detailPinned: false,
    hoverId: null,
    hoverSuppressedUntil: 0,
    ruleBindings: new Map(),
    listeners: new Map(),
    abort: new AbortController(),
    stage: pending<HTMLDivElement>(),
    canvas: pending<HTMLDivElement>(),
    list: pending<HTMLDivElement>(),
    live: pending<HTMLParagraphElement>(),
    status: pending<HTMLDivElement>(),
    diagnosticsBox: pending<HTMLDivElement>(),
    settingsPanel: pending<SettingsPanel>(),
    detail: pending<DetailCard>(),
    walkBar: pending<WalkBar>(),
    suppressClick: false,
    pointers: new Map(),
    toolbarVisible: options.toolbar !== false,
    settingsVisible: options.settings !== false,
    silentErrors: options.silentErrors === true,
    hooks: {
      selectNode: () => undefined,
      reloadMessages: () => undefined,
      onLocaleChange: () => undefined,
    },
  };
}

export function windowOf(core: DiagramCore): Window {
  return core.document.defaultView ?? (globalThis as unknown as Window);
}

export function hasWalk(core: DiagramCore): boolean {
  return core.preset?.features?.walk === true;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function mergeMessagePatches(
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

export function definedValues<T extends object>(source: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) (result as Record<string, unknown>)[key] = value;
  }
  return result;
}

export function hashDoc(doc: GraphDoc): string {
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
export function shortestPath(
  doc: GraphDoc,
  startId: NodeId | undefined,
  targetId: NodeId,
): NodeId[] {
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

export function nextDirection(direction: Direction): Direction {
  const index = DIRECTIONS.indexOf(direction);
  return DIRECTIONS[(index + 1) % DIRECTIONS.length];
}

export function titleText(core: DiagramCore): string {
  return (
    core.title ??
    core.options.title ??
    core.doc.meta.title ??
    core.messages.ui.treeLabel ??
    ""
  );
}

export function t(
  core: DiagramCore,
  key: string,
  params?: Record<string, string | number>,
): string {
  return translate(core.messages, key, params);
}

/** True when the host declared a table for this code. */
export function customTableFor(core: DiagramCore, code: string): boolean {
  const custom = normalizeLocale(core.customMessages?.locale ?? "");
  return !!custom && custom === normalizeLocale(code);
}

/** A shipped or host-supplied code; anything else becomes the fallback. */
export function localeFor(core: DiagramCore, code: string): string {
  const normalized = normalizeLocale(code || "");
  if (matchLocale(normalized)) return normalized;
  if (customTableFor(core, normalized)) return normalized;
  if (core.options.locales?.some((value) => normalizeLocale(value) === normalized)) {
    return normalized;
  }
  return resolveLocale(normalized);
}

/** Write the active language and direction on the host, unless it set its own. */
export function applyHostLanguage(core: DiagramCore): void {
  const code = normalizeLocale(core.settings.locale || core.messages.locale || "en");
  if (core.hostLang == null) core.element.setAttribute("lang", code);
  const dir =
    core.options.dir ??
    core.hostDir ??
    localeInfo[code]?.dir ??
    (normalizeLocale(core.messages.locale) === code ? core.messages.dir : "ltr");
  core.element.setAttribute("dir", dir);
}

/** The host name: an explicit title, the document title, else the UI label. */
export function updateHostLabel(core: DiagramCore): void {
  const label =
    core.options.title ?? core.doc.meta.title ?? core.messages.ui.treeLabel ?? "";
  if (label) core.element.setAttribute("aria-label", label);
  else core.element.removeAttribute("aria-label");
}

export function emit<K extends DiagramEventName>(
  core: DiagramCore,
  name: K,
  data: DiagramEventMap[K],
): void {
  const listeners = core.listeners.get(name);
  if (listeners) for (const listener of listeners) listener(data as never);
}

export function getRule(core: DiagramCore, id: NodeId): string | undefined {
  return core.ruleBindings.get(id) ?? core.doc.nodes.find((node) => node.id === id)?.rule;
}

export function nodeElement(core: DiagramCore, id: NodeId): NodeElement | null {
  if (!core.svg) return null;
  for (const element of core.svg.querySelectorAll<NodeElement>(".pq-node")) {
    if (element.dataset.nodeId === id) return element;
  }
  return null;
}

export function cssEscape(value: string): string {
  const escape = (globalThis as { CSS?: { escape?: (input: string) => string } }).CSS?.escape;
  return escape ? escape(value) : value.replace(/["\\]/g, "\\$&");
}

/** A canvas measurer with a small cache; the DOM fallback is approximate. */
export function createMeasure(
  document: Document,
  cache: Map<string, number>,
): Measure {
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
