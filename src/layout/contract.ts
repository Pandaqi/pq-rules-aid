/**
 * The layout contract. M2 ships the layered and manual engines; a host can
 * replace the engine with one function. Layout never touches the DOM: the
 * controller passes a `measure` callback and CSS-derived numbers.
 */
import type { EdgeStyle, GraphDoc, GraphNode, Media, NodeId, Shape } from "../model/types";

export type Measure = (text: string, style: TextStyle) => number;

export interface TextStyle {
  fontFamily: string;
  /** 15 by default, read from --pq-tree-font-size. */
  fontSize: number;
  /** 500 by default. */
  fontWeight: number;
  /** 1.35 by default. */
  lineHeight: number;
  /** 14 by default. */
  padX: number;
  /** 12 by default. */
  padY: number;
}

export interface LayoutOptions {
  engine?: LayoutEngine | "layered" | "manual";
  measure: Measure;
  direction?: "down" | "right" | "up" | "left";
  /** Default for edges whose own style is undefined. */
  edgeStyle?: EdgeStyle;
  minNodeWidth?: number;
  maxNodeWidth?: number;
  rankGap?: number;
  siblingGap?: number;
  componentGap?: number;
  padding?: number;
  groupPadding?: number;
  edgeGap?: number;
  labelGap?: number;
  mediaGap?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  padX?: number;
  padY?: number;
  /** Shape per node. Defaults to `node.shape ?? "rounded"`. */
  shapeFor?: (node: GraphNode) => Shape;
  /** Shorten return edges to a tagged stub. Default `auto`. */
  loopbacks?: "auto" | "full";
}

export interface LayoutContext {
  measure: Measure;
  options: Required<LayoutOptions>;
}

export interface LayoutEngine {
  id: string;
  layout(doc: GraphDoc, context: LayoutContext): LayoutResult;
}

export interface TextRun {
  text: string;
  bold: boolean;
  italic: boolean;
}

export interface NodeBox {
  id: NodeId;
  /** Top-left corner. */
  x: number;
  y: number;
  w: number;
  h: number;
  lines: TextRun[][];
  kind: string;
  shape: Shape;
  media?: Media;
  pinned: boolean;
}

export interface EdgeRoute {
  id: string;
  from: NodeId;
  to: NodeId;
  /** Waypoints. The renderer turns them into a path. */
  points: { x: number; y: number }[];
  /** Drawn around the side: rank[to] <= rank[from]. */
  back: boolean;
  label?: { x: number; y: number };
  icon?: string;
  style: EdgeStyle;
  /** A short marker with a target tag instead of a full path. */
  stub?: boolean;
  /** The tag shown on a stub, for example “↩ Start”. */
  stubText?: string;
}

/** A visual box around nodes with the same group. It does not affect ranking. */
export interface GroupBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface LayoutResult {
  boxes: Map<NodeId, NodeBox>;
  routes: EdgeRoute[];
  /** A custom engine may omit groups. */
  groups?: GroupBox[];
  bounds: { x: number; y: number; w: number; h: number };
}

export type LayoutFunction = (doc: GraphDoc, options: LayoutOptions) => LayoutResult;
