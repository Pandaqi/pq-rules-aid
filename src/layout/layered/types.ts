/** Shared shapes for the layered pipeline. No phase owns another phase's data. */
import type { GraphEdge, GraphNode, Port } from "../../model/types";
import type { NodeBox } from "../contract";

export interface Item {
  id: string;
  dummy: boolean;
  node?: GraphNode;
  box?: NodeBox;
  rank: number;
  component: number;
  sortKey: number;
  rankSize: number;
  crossSize: number;
  crossCenter: number;
  above: Item[];
  below: Item[];
}

export interface Pair {
  key: string;
  from: string;
  to: string;
  back: boolean;
}

/** The occupied interval of one rank, along the cross axis. */
export interface Band {
  low: number;
  high: number;
}

/** One end of an edge, with the box and side it leaves or enters. */
export interface Endpoint {
  edge: GraphEdge;
  edgeIndex: number;
  end: "from" | "to";
  nodeId: string;
  box: NodeBox;
  other: NodeBox;
  side: Port;
  offset: number;
}

export const DUMMY_GAP = 24;
// One lane per route in a gap, 2 px apart. Twelve lanes fit inside the
// default 56 px rank gap; the gallery test guards this limit.
export const LANE_SLOTS = 12;
export const LANE_STEP = 2;

export function keyOf(from: string, to: string): string {
  return `${from}\u0000${to}`;
}

export function uniq<T>(values: T[]): T[] {
  return [...new Set(values)];
}
