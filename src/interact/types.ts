import type {
  Arrow,
  Diagnostic,
  Direction,
  EdgeStyle,
  GraphDoc,
  GraphNode,
  NodeId,
  Shape,
} from "../model/types";
import type { LayoutOptions, Measure, NodeBox } from "../layout/contract";
import type { Messages } from "../i18n/types";
import type { TreeTheme } from "../theme/wear";

/**
 * Presentation defaults a preset may set. It cannot carry a document, a
 * parser, a measure function or an event handler: a preset is not a second
 * application.
 */
export interface PresetDefaults {
  theme?: string;
  direction?: Direction;
  edgeStyle?: EdgeStyle;
  arrow?: Arrow;
  fontSize?: number;
  maxNodeWidth?: number;
  rankGap?: number;
  siblingGap?: number;
  padding?: number;
  motion?: MotionPreference;
  locale?: string;
  /** `auto` shortens return edges. Plain diagrams keep full paths. */
  loopbacks?: LoopbackStyle;
}

/** The part of a preset the interaction layer needs. Every field is optional but `id`. */
export interface DiagramPresetLike {
  id: string;
  name?: string;
  defaults?: PresetDefaults;
  features?: { walk?: boolean; editor?: boolean };
  kinds?: Record<string, { shape: Shape }>;
  /** Custom shape path data by shape name. */
  shapes?: Record<string, (box: NodeBox) => string>;
  /** Custom icon tokens: a path string or a list of path strings. */
  icons?: Record<string, string | string[]>;
  messages?: Partial<Messages>;
  shapeFor?(kind: string): Shape;
}

export type Mode = "read" | "walk" | "edit";
export type ViewKind = "tree" | "list";
export type MotionPreference = "auto" | "full" | "reduced" | "none";
export type ResolvedMotion = "full" | "reduced" | "none";
export type DetailLevel = "brief" | "medium" | "full";
export type LoopbackStyle = "auto" | "full";

/** The serializable subset that the display panel edits. */
export interface ViewSettings {
  theme: string;
  direction: Direction;
  fontSize: number;
  maxNodeWidth: number;
  rankGap: number;
  siblingGap: number;
  padding: number;
  edgeStyle: EdgeStyle;
  motion: MotionPreference;
  locale: string;
  /** `brief` keeps the first levels and tags the rest. */
  detail: DetailLevel;
  /** `auto` shortens return edges to a tagged stub. */
  loopbacks: LoopbackStyle;
  /** Read the current step and choices aloud with the Web Speech API. */
  voice: boolean;
}

export interface ViewOptions {
  doc?: GraphDoc;
  theme?: TreeTheme;
  direction?: Direction;
  mode?: Mode;
  view?: ViewKind;
  toolbar?: boolean;
  settings?: boolean;
  locale?: string;
  messages?: Partial<Messages>;
  motion?: MotionPreference;
  /** Start in the short, friendly view. */
  brief?: boolean;
  /** Start with spoken step callouts. Default false. */
  voice?: boolean;
  /** Texts per locale. A language switch takes the matching entry. */
  texts?: Record<string, string>;
  loopbacks?: LoopbackStyle;
  dir?: "ltr" | "rtl";
  locales?: string[];
  layout?: Partial<Omit<LayoutOptions, "measure">>;
  preset?: DiagramPresetLike;
  /** Accessible name for the host. */
  title?: string;
  /** Optional long description for the SVG. */
  description?: string;
  edgeStyle?: EdgeStyle;
  showStart?: boolean;
  /** A host can replace the canvas measurer, for tests or for a custom font. */
  measure?: Measure;
  /** Called after a node is selected. */
  onNodeClick?: (node: GraphNode) => void;
  /** Open this step on the first draw. A hidden step expands the full tree. */
  step?: NodeId;
  /** Build a shareable URL for one step; adds the detail card's copy button. */
  linkForNode?: (id: NodeId) => string | undefined;
  /** Keep display settings for this tree in localStorage. Default true. */
  persist?: boolean;
  /** Log fetch and parse problems instead of showing them inline. */
  silentErrors?: boolean;
  /** Explicit storage key. Defaults to `src`, else a hash of the document. */
  settingsKey?: string;
  /** CSS height for the host. Default 560px from the stylesheet. */
  height?: string;
}

/** Kept as an alias so M3 code and the public core keep the same name. */
export interface DiagramOptions extends ViewOptions {}

export interface WalkState {
  current: NodeId;
  history: NodeId[];
}

export interface InteractionState {
  mode: Mode;
  view: ViewKind;
  selected: NodeId | null;
  path: NodeId[];
  walk: WalkState | null;
  zoom: number;
  pan: { x: number; y: number };
  userZoomed: boolean;
  direction: Direction;
  theme: string;
  locale: string;
  motion: ResolvedMotion;
  settingsOpen: boolean;
  searchOpen: boolean;
  helpOpen: boolean;
}

export interface DiagramChange {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
}

export interface DiagramEventMap {
  nodeclick: { node: GraphNode };
  /** The selected step changed; null means nothing is selected. */
  select: { node: GraphNode | null };
  walkstep: { node: GraphNode; edge?: import("../model/types").GraphEdge; path: NodeId[] };
  walkend: { node: GraphNode; path: NodeId[] };
  change: DiagramChange;
  /** After every SVG render; the editor re-adds its handles here. */
  render: { doc: GraphDoc };
  settings: { settings: ViewSettings };
  /** The interface table changed. Chrome and the editor relabel themselves. */
  messages: { messages: Messages };
  ruleclick: { rule: string; node?: GraphNode };
}

export type DiagramEventName = keyof DiagramEventMap;
