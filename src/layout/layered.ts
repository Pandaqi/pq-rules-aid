/**
 * Public layered-engine entry. The pipeline lives in `./layered/`, one module
 * per phase; this file only exposes the engine and its convenience function.
 */
import type { LayoutContext, LayoutEngine, LayoutResult } from "./contract";
import { LayeredEngine } from "./layered/engine";

export const layeredEngine: LayoutEngine = new LayeredEngine();

export function layoutLayered(
  doc: Parameters<LayoutEngine["layout"]>[0],
  context: LayoutContext,
): LayoutResult {
  return layeredEngine.layout(doc, context);
}
