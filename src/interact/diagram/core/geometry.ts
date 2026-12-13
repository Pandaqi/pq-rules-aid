import type { Direction, NodeId } from "../../../model/types";
import { DIRECTIONS } from "../../../model/types";
import type { LayoutResult } from "../../../layout/contract";

export const ZOOM_MIN = 0.2;
// Auto-fit keeps wide trees readable and lets the reader pan. The fit button
// still shows the whole tree.
export const FIT_MIN = 0.6;
export const ZOOM_MAX = 3;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function nextDirection(direction: Direction): Direction {
  const index = DIRECTIONS.indexOf(direction);
  return DIRECTIONS[(index + 1) % DIRECTIONS.length];
}

/** The nearest node centre in one direction, for arrow-key navigation. */
export function nearestInDirection(
  result: LayoutResult,
  from: NodeId,
  direction: Direction,
): NodeId | undefined {
  const current = result.boxes.get(from);
  if (!current) return undefined;
  const bounds = result.bounds;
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
  for (const [id, box] of result.boxes) {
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
  return best?.id;
}
