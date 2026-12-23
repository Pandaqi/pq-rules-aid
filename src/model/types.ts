/**
 * The graph model. It knows nothing about parsing, layout or the DOM.
 * Other frameworks (org charts, lore graphs, flows) use this model as is.
 */

export type NodeId = string;
export type Direction = "down" | "right" | "up" | "left";
export type Format = "outline" | "headings";
export type IndentStyle = "spaces" | "tabs";
export type EdgeStyle = "curve" | "orthogonal" | "straight";
export type EdgeDash = "solid" | "dashed" | "dotted";
export type Arrow = "end" | "both" | "none";
export type Port = "auto" | "top" | "right" | "bottom" | "left";
/** The six built-in shapes. A host may add a custom name through the render `shapes` map. */
export type BuiltinShape = "rounded" | "chamfer" | "pill" | "ellipse" | "diamond" | "none";
export type Shape = BuiltinShape | (string & {});
export type MediaPosition = "left" | "top" | "background";

export const DIRECTIONS = ["down", "right", "up", "left"] as const;
export const FORMATS = ["outline", "headings"] as const;
export const INDENT_STYLES = ["spaces", "tabs"] as const;
export const EDGE_STYLES = ["curve", "orthogonal", "straight"] as const;
export const EDGE_DASHES = ["solid", "dashed", "dotted"] as const;
export const ARROWS = ["end", "both", "none"] as const;
export const PORTS = ["auto", "top", "right", "bottom", "left"] as const;
export const SHAPES = ["rounded", "chamfer", "pill", "ellipse", "diamond", "none"] as const;
export const MEDIA_POSITIONS = ["left", "top", "background"] as const;

export function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

export const isDirection = (v: string): v is Direction => isOneOf(DIRECTIONS, v);
export const isFormat = (v: string): v is Format => isOneOf(FORMATS, v);
export const isIndentStyle = (v: string): v is IndentStyle => isOneOf(INDENT_STYLES, v);
export const isEdgeStyle = (v: string): v is EdgeStyle => isOneOf(EDGE_STYLES, v);
export const isEdgeDash = (v: string): v is EdgeDash => isOneOf(EDGE_DASHES, v);
export const isArrow = (v: string): v is Arrow => isOneOf(ARROWS, v);
export const isPort = (v: string): v is Port => isOneOf(PORTS, v);
export const isShape = (v: string): v is Shape => isOneOf(SHAPES, v);
export const isMediaPosition = (v: string): v is MediaPosition => isOneOf(MEDIA_POSITIONS, v);

export interface Media {
  image?: string;
  icon?: string;
  alt?: string;
  position: MediaPosition;
  width?: number;
  height?: number;
}

export interface GraphDoc {
  /** Insertion order is kept. Holds start, theme, direction, locale, motion and free metadata. */
  meta: Record<string, string>;
  /** Source format. Omitted for a hand-built document. */
  format?: Format;
  /** Writer preference. Omitted means spaces. */
  indent?: IndentStyle;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface GraphNode {
  id: NodeId;
  text: string;
  /** "action" and "decision" are presets. Any other token is a custom kind. */
  kind: string;
  shape?: Shape;
  /** Parser bookkeeping: the node was written with an ID. */
  explicitId?: boolean;
  note?: string;
  /** ID of a pq-rulebook section. */
  rule?: string;
  /** Visual group box label. Does not affect ranking. */
  group?: string;
  classes?: string[];
  media?: Media;
  pos?: { x: number; y: number };
  size?: { w: number; h: number };
  attrs?: Record<string, string>;
  /** Position in a numbered list of steps that happen in order. */
  step?: number;
  /** View-only: how many steps the short view hides behind this one. */
  briefMore?: number;
  line?: number;
}

export interface GraphEdge {
  /** Stable in-memory id: `${from}->${to}:${index}`. */
  id: string;
  from: NodeId;
  to: NodeId;
  /** Parser bookkeeping. Default is "link". */
  role?: "child" | "link";
  label?: string;
  /** Edge icon: a built-in token or an image URL. */
  icon?: string;
  style?: EdgeStyle;
  dash?: EdgeDash;
  arrow?: Arrow;
  width?: number;
  ports?: { from: Port; to: Port };
  labelPos?: number;
  /** Draw a short marker instead of the full path. The label names the target. */
  stub?: boolean;
  /** A shortcut to a later step. The tree and walk mode hide it. */
  sequence?: boolean;
  attrs?: Record<string, string>;
  line?: number;
}

export type TreeDoc = GraphDoc;
export type TreeNode = GraphNode;
export type TreeEdge = GraphEdge;

export const DIAGNOSTIC_CODES = [
  "E_INDENT",
  "E_DUP_ID",
  "E_UNKNOWN_REF",
  "E_EMPTY_TEXT",
  "E_ATTR",
  "E_START",
  "E_FORMAT",
  "E_JUMP_NO_PARENT",
  "E_HEADING_DEPTH",
  "E_INTERNAL",
  "W_HEADING_SKIP",
  "W_BAD_TAG",
  "W_DUP_LABEL",
  "W_UNREACHABLE",
  "W_NO_OUTCOMES",
  "W_DUP_EDGE",
  "W_UNKNOWN_ATTR",
  "W_UNKNOWN_SHAPE",
  "W_UNKNOWN_EDGE",
  "W_BAD_URL",
  "W_FORMAT_FALLBACK",
  "W_BAD_KIND",
] as const;

export type DiagnosticCode = (typeof DIAGNOSTIC_CODES)[number];

export interface Diagnostic {
  severity: "error" | "warning";
  /** Stable identifier. The interface turns it into a sentence. */
  code: DiagnosticCode;
  params?: Record<string, string | number>;
  line: number;
  column: number;
  nodeId?: NodeId;
}

export interface ParseResult {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
}

export function emptyDoc(meta: Record<string, string> = {}): GraphDoc {
  return { meta, nodes: [], edges: [] };
}
