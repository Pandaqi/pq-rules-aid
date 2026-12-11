import type {
  Diagnostic,
  Direction,
  EdgeStyle,
  GraphDoc,
  GraphNode,
  NodeId,
  Shape,
} from "../model/types";
import type { LayoutOptions, Measure } from "../layout/contract";
import type { Messages } from "../i18n/types";

/** The part of a preset the interaction layer needs. */
export interface DiagramPresetLike {
  id: string;
  name: string;
  defaults: { theme: string; direction: Direction; edgeStyle?: EdgeStyle };
  features: { walk: boolean; editor: boolean };
  kinds?: Record<string, { shape: Shape }>;
  shapeFor?(kind: string): Shape;
}

export type Mode = "read" | "walk";
export type ViewKind = "tree" | "list";
export type MotionPreference = "auto" | "full" | "reduced" | "none";
export type ResolvedMotion = "full" | "reduced" | "none";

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
}

export interface ViewOptions {
  doc?: GraphDoc;
  theme?: string;
  direction?: Direction;
  mode?: Mode;
  view?: ViewKind;
  toolbar?: boolean;
  settings?: boolean;
  locale?: string;
  messages?: Partial<Messages>;
  motion?: MotionPreference;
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
}

export interface DiagramChange {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
}

export interface DiagramEventMap {
  nodeclick: { node: GraphNode };
  walkstep: { node: GraphNode; edge?: import("../model/types").GraphEdge; path: NodeId[] };
  walkend: { node: GraphNode; path: NodeId[] };
  change: DiagramChange;
  settings: { settings: ViewSettings };
  ruleclick: { rule: string; node?: GraphNode };
}

export type DiagramEventName = keyof DiagramEventMap;
