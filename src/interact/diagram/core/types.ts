import type { Diagnostic, GraphDoc, NodeId } from "../../../model/types";
import type { LayoutOptions, LayoutResult, Measure } from "../../../layout/contract";
import type { Messages } from "../../../i18n/types";
import type { Toolbar } from "../../ui/toolbar";
import type { SettingsPanel } from "../../ui/settings-panel";
import type { DetailCard } from "../../ui/detail";
import type { WalkBar } from "../../ui/walk";
import type { VoiceSpeaker } from "../../voice";
import type {
  DiagramEventName,
  DiagramPresetLike,
  InteractionState,
  Mode,
  ViewKind,
  ViewOptions,
  ViewSettings,
} from "../../types";

/** A rendered node group; the editor draws over it. */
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
  redraw(): void;
}

/**
 * Everything a diagram keeps besides its chrome: the input document, the
 * resolved settings, the reader's place and the live resources.
 */
export interface DiagramState {
  element: HTMLElement;
  document: Document;
  options: ViewOptions;
  preset?: DiagramPresetLike;

  doc: GraphDoc;
  fullDoc: GraphDoc;
  /** Steps of a short view the reader opened by hand. */
  expanded: Set<NodeId>;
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
  inlineSettings: Set<SettingsNumberKey>;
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

/** The DOM and widgets the diagram builds around its state. */
export interface DiagramChrome {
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
  briefBar: HTMLElement;
  search: import("../../ui/search").SearchPanel;
  help: import("../../ui/help").ShortcutSheet;
  voice: VoiceSpeaker;
}

/** One mutable object for state and chrome; feature modules take it explicitly. */
export interface DiagramCore extends DiagramState, DiagramChrome {}

/** Numeric settings map to CSS custom properties on the host. */
export type SettingsNumberKey = "fontSize" | "maxNodeWidth" | "rankGap" | "siblingGap" | "padding";
