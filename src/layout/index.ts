/**
 * M2: deterministic layout. `layout(doc, options)` picks the layered engine,
 * the manual engine, or a host-supplied engine. No DOM access here.
 */
import type { GraphDoc } from "../model/types";
import type {
  LayoutContext,
  LayoutEngine,
  LayoutFunction,
  LayoutOptions,
  LayoutResult,
} from "./contract";
import { layeredEngine } from "./layered";
import { manualEngine } from "./manual";

export type * from "./contract";
export { measureNode, wrapText, splitRuns, measureTextWidth, runsWidth, mediaReservation, styleOf } from "./measure";
export type { MeasuredNode, MediaReservation } from "./measure";
export { layeredEngine, layoutLayered } from "./layered";
export { manualEngine, layoutManual } from "./manual";
export { groupBoxes } from "./groups";
export type { Point } from "./geometry";

export const LAYOUT_DEFAULTS = {
  engine: "layered" as const,
  direction: "down" as const,
  edgeStyle: "curve" as const,
  minNodeWidth: 120,
  maxNodeWidth: 240,
  rankGap: 56,
  siblingGap: 28,
  componentGap: 80,
  padding: 24,
  groupPadding: 16,
  edgeGap: 12,
  labelGap: 10,
  mediaGap: 8,
  fontFamily: "system-ui, sans-serif",
  fontSize: 15,
  fontWeight: 500,
  lineHeight: 1.35,
  padX: 14,
  padY: 12,
  loopbacks: "auto" as const,
} as const;

export type ResolvedLayoutOptions = Required<LayoutOptions>;

/** Explicit JS option -> CSS token (read by the controller) -> these defaults. */
export function resolveLayoutOptions(options: LayoutOptions): ResolvedLayoutOptions {
  const resolved: ResolvedLayoutOptions = {
    ...LAYOUT_DEFAULTS,
    measure: options.measure,
    shapeFor: (node) => node.shape ?? "rounded",
  };
  const record = options as unknown as Record<string, unknown>;
  for (const name of Object.keys(resolved)) {
    const value = record[name];
    if (value !== undefined) (resolved as unknown as Record<string, unknown>)[name] = value;
  }
  return resolved;
}

export const layout: LayoutFunction = (doc: GraphDoc, options: LayoutOptions): LayoutResult => {
  const resolved = resolveLayoutOptions(options);
  const context: LayoutContext = { measure: resolved.measure, options: resolved };
  const engine = resolved.engine;
  if (typeof engine === "object") return (engine as LayoutEngine).layout(doc, context);
  if (engine === "manual") return manualEngine.layout(doc, context);
  return layeredEngine.layout(doc, context);
};
