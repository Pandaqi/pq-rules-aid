/** Small geometry helpers shared by the layered and manual engines. */
import type { Box } from "../model/doc";
import type { Port } from "../model/types";

export interface Point {
  x: number;
  y: number;
}

export function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function pointRound(point: Point): Point {
  return { x: round(point.x), y: round(point.y) };
}

/** A point on a box side, moved along the side by `offset`. */
export function portPoint(box: Box, side: Port, offset = 0): Point {
  switch (side) {
    case "top":
      return pointRound({ x: box.x + box.w / 2 + offset, y: box.y });
    case "bottom":
      return pointRound({ x: box.x + box.w / 2 + offset, y: box.y + box.h });
    case "left":
      return pointRound({ x: box.x, y: box.y + box.h / 2 + offset });
    case "right":
    default:
      return pointRound({ x: box.x + box.w, y: box.y + box.h / 2 + offset });
  }
}

export function centerOf(box: Box): Point {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

/** Which side of `box` faces `other`, by the larger delta. */
export function facingSide(box: Box, other: Box): Port {
  const a = centerOf(box);
  const b = centerOf(other);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

export function opposite(side: Port): Port {
  switch (side) {
    case "top":
      return "bottom";
    case "bottom":
      return "top";
    case "left":
      return "right";
    case "right":
    default:
      return "left";
  }
}

/**
 * Spread endpoints that share a side. The list must already be sorted by the
 * other endpoint. The gap shrinks when the side is short, so two labels never
 * sit on top of each other.
 */
export function spreadOffsets(count: number, sideLength: number, gap: number): number[] {
  if (count <= 1) return [0];
  const usable = Math.max(0, sideLength / 2 - 6);
  const spacing = Math.min(gap, (usable * 2) / (count - 1));
  const offsets: number[] = [];
  for (let index = 0; index < count; index++) {
    offsets.push(round((index - (count - 1) / 2) * spacing));
  }
  return offsets;
}

export function sideLength(box: Box, side: Port): number {
  return side === "top" || side === "bottom" ? box.w : box.h;
}

/** A point at fraction `t` of a polyline, plus a perpendicular offset. */
export function labelPoint(points: Point[], t: number, gap: number): Point {
  if (!points.length) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];
  const segments: number[] = [];
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const length = distance(points[index - 1], points[index]);
    segments.push(length);
    total += length;
  }
  if (total === 0) {
    const only = points[0];
    return { x: round(only.x), y: round(only.y - gap) };
  }
  const target = Math.min(1, Math.max(0, t)) * total;
  let walked = 0;
  for (let index = 0; index < segments.length; index++) {
    const length = segments[index];
    if (walked + length >= target || index === segments.length - 1) {
      const local = length === 0 ? 0 : (target - walked) / length;
      const a = points[index];
      const b = points[index + 1];
      const x = a.x + (b.x - a.x) * local;
      const y = a.y + (b.y - a.y) * local;
      const dx = length === 0 ? 0 : (b.x - a.x) / length;
      const dy = length === 0 ? 0 : (b.y - a.y) / length;
      return { x: round(x + dy * gap), y: round(y - dx * gap) };
    }
    walked += length;
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function unionBox(boxes: Box[]): Box | undefined {
  if (!boxes.length) return undefined;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of boxes) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.w);
    maxY = Math.max(maxY, box.y + box.h);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function selfLoopPoints(
  box: Box,
  side: Port,
  from: Point,
  to: Point,
): Point[] {
  const mid = side === "left" || side === "right" ? (from.y + to.y) / 2 : (from.x + to.x) / 2;
  const spread = 26;
  switch (side) {
    case "left": {
      const out = box.x - 28;
      return [from, { x: out, y: mid - spread }, { x: out, y: mid + spread }, to];
    }
    case "top": {
      const out = box.y - 28;
      return [from, { x: mid - spread, y: out }, { x: mid + spread, y: out }, to];
    }
    case "bottom": {
      const out = box.y + box.h + 28;
      return [from, { x: mid - spread, y: out }, { x: mid + spread, y: out }, to];
    }
    case "right":
    default: {
      const out = box.x + box.w + 28;
      return [from, { x: out, y: mid - spread }, { x: out, y: mid + spread }, to];
    }
  }
}

/** Segment vs rectangle, inclusive. Used by tests through the debug page. */
export function segmentHitsBox(a: Point, b: Point, box: Box): boolean {
  const steps = Math.max(1, Math.ceil(distance(a, b)));
  for (let step = 0; step <= steps; step++) {
    const t = step / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) return true;
  }
  return false;
}
