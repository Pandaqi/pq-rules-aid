import type { EdgeStyle } from "../model/types";
import type { Point } from "../layout/geometry";

function fixed(value: number): string {
  return (Math.round(value * 100) / 100).toString();
}

export function straightPath(points: Point[]): string {
  if (!points.length) return "";
  const [first, ...rest] = points;
  return [`M ${fixed(first.x)} ${fixed(first.y)}`, ...rest.map((point) => `L ${fixed(point.x)} ${fixed(point.y)}`)].join(" ");
}

function smoothTwo(a: Point, b: Point): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let c1: Point;
  let c2: Point;
  if (Math.abs(dy) >= Math.abs(dx)) {
    c1 = { x: a.x, y: a.y + dy * 0.35 };
    c2 = { x: b.x, y: b.y - dy * 0.35 };
  } else {
    c1 = { x: a.x + dx * 0.35, y: a.y };
    c2 = { x: b.x - dx * 0.35, y: b.y };
  }
  return `M ${fixed(a.x)} ${fixed(a.y)} C ${fixed(c1.x)} ${fixed(c1.y)} ${fixed(c2.x)} ${fixed(c2.y)} ${fixed(b.x)} ${fixed(b.y)}`;
}

function lengthOf(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function towards(from: Point, to: Point, distance: number): Point {
  const length = lengthOf(from, to);
  if (length < 0.01) return { ...from };
  return {
    x: from.x + ((to.x - from.x) / length) * distance,
    y: from.y + ((to.y - from.y) / length) * distance,
  };
}

/** A polyline with small, rounded corners. It follows the waypoints exactly,
 * so a route never overshoots or loops back on itself. */
export function curvePath(points: Point[]): string {
  if (!points.length) return "";
  if (points.length === 1) return `M ${fixed(points[0].x)} ${fixed(points[0].y)}`;
  if (points.length === 2) return smoothTwo(points[0], points[1]);
  const parts = [`M ${fixed(points[0].x)} ${fixed(points[0].y)}`];
  for (let index = 1; index < points.length - 1; index++) {
    const before = points[index - 1];
    const corner = points[index];
    const after = points[index + 1];
    const radius = Math.min(14, lengthOf(before, corner) / 2, lengthOf(corner, after) / 2);
    if (radius < 0.6) {
      parts.push(`L ${fixed(corner.x)} ${fixed(corner.y)}`);
      continue;
    }
    const start = towards(corner, before, radius);
    const end = towards(corner, after, radius);
    parts.push(
      `L ${fixed(start.x)} ${fixed(start.y)}`,
      `Q ${fixed(corner.x)} ${fixed(corner.y)} ${fixed(end.x)} ${fixed(end.y)}`,
    );
  }
  const last = points[points.length - 1];
  parts.push(`L ${fixed(last.x)} ${fixed(last.y)}`);
  return parts.join(" ");
}

function orthogonalPoints(points: Point[]): Point[] {
  if (points.length < 2) return points;
  const result: Point[] = [points[0]];
  let horizontal = Math.abs(points[1].x - points[0].x) > Math.abs(points[1].y - points[0].y);
  for (let index = 1; index < points.length; index++) {
    const previous = result[result.length - 1];
    const next = points[index];
    if (previous.x !== next.x && previous.y !== next.y) {
      result.push(horizontal ? { x: next.x, y: previous.y } : { x: previous.x, y: next.y });
      horizontal = !horizontal;
    }
    result.push(next);
    if (index > 0) {
      const before = result[result.length - 3];
      const at = result[result.length - 2];
      const after = result[result.length - 1];
      if (before && at && after) horizontal = Math.abs(at.y - after.y) < 0.01;
    }
  }
  return result;
}

/** Orthogonal polyline with rounded turns. */
export function orthogonalPath(points: Point[], radius = 8): string {
  const path = orthogonalPoints(points);
  if (path.length < 2) return straightPath(path);
  const parts = [`M ${fixed(path[0].x)} ${fixed(path[0].y)}`];
  for (let index = 1; index < path.length - 1; index++) {
    const previous = path[index - 1];
    const corner = path[index];
    const next = path[index + 1];
    const inLength = Math.hypot(corner.x - previous.x, corner.y - previous.y);
    const outLength = Math.hypot(next.x - corner.x, next.y - corner.y);
    if (inLength < 0.01 || outLength < 0.01) {
      parts.push(`L ${fixed(next.x)} ${fixed(next.y)}`);
      continue;
    }
    const r = Math.min(radius, inLength / 2, outLength / 2);
    const before = {
      x: corner.x + ((previous.x - corner.x) / inLength) * r,
      y: corner.y + ((previous.y - corner.y) / inLength) * r,
    };
    const after = {
      x: corner.x + ((next.x - corner.x) / outLength) * r,
      y: corner.y + ((next.y - corner.y) / outLength) * r,
    };
    parts.push(`L ${fixed(before.x)} ${fixed(before.y)}`);
    parts.push(`Q ${fixed(corner.x)} ${fixed(corner.y)} ${fixed(after.x)} ${fixed(after.y)}`);
  }
  const last = path[path.length - 1];
  parts.push(`L ${fixed(last.x)} ${fixed(last.y)}`);
  return parts.join(" ");
}

export function pathFromPoints(points: Point[], style: EdgeStyle): string {
  if (style === "orthogonal") return orthogonalPath(points);
  if (style === "straight") return straightPath(points);
  return curvePath(points);
}

function tangentAt(points: Point[], index: number): Point {
  const current = points[index];
  const previous = points[Math.max(0, index - 1)];
  const next = points[Math.min(points.length - 1, index + 1)];
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.01) return { x: 0, y: 0 };
  const before = Math.hypot(current.x - previous.x, current.y - previous.y);
  const after = Math.hypot(next.x - current.x, next.y - current.y);
  const scale = Math.min(before || after, after || before) * 0.35;
  return { x: (dx / length) * scale, y: (dy / length) * scale };
}

/**
 * A filled triangle from the real path's final tangent. Orthogonal elbows and
 * smooth curves may arrive from a different direction than the raw waypoints.
 * A real path, not a marker, so CSS and export colour it.
 */
export function arrowPath(
  points: Point[],
  atEnd = true,
  size = 9,
  style: EdgeStyle = "straight",
): string {
  if (points.length < 2) return "";
  const path = style === "orthogonal" ? orthogonalPoints(points) : points;
  if (path.length < 2) return "";

  let tip = atEnd ? path[path.length - 1] : path[0];
  let from = atEnd ? path[path.length - 2] : path[1];
  if (style === "curve") {
    if (path.length === 2) {
      const [a, b] = path;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.abs(dy) >= Math.abs(dx)) {
        from = atEnd ? { x: b.x, y: b.y - dy * 0.45 } : { x: a.x, y: a.y + dy * 0.45 };
        tip = atEnd ? b : a;
      } else {
        from = atEnd ? { x: b.x - dx * 0.45, y: b.y } : { x: a.x + dx * 0.45, y: a.y };
        tip = atEnd ? b : a;
      }
    } else {
      const index = atEnd ? path.length - 1 : 0;
      const tangent = tangentAt(path, index);
      tip = path[index];
      from = atEnd
        ? { x: tip.x - tangent.x, y: tip.y - tangent.y }
        : { x: tip.x + tangent.x, y: tip.y + tangent.y };
    }
  }

  const dx = tip.x - from.x;
  const dy = tip.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.01) return "";
  const ux = dx / length;
  const uy = dy / length;
  const base = { x: tip.x - ux * size, y: tip.y - uy * size };
  const half = size * 0.45;
  const left = { x: base.x - uy * half, y: base.y + ux * half };
  const right = { x: base.x + uy * half, y: base.y - ux * half };
  return `M ${fixed(tip.x)} ${fixed(tip.y)} L ${fixed(left.x)} ${fixed(left.y)} L ${fixed(right.x)} ${fixed(right.y)} Z`;
}
