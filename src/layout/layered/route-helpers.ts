/** Port spreading, lane placement and path cleanup for edge routes. */
import type { Direction } from "../../model/types";
import { centerOf, type Point, sideLength, spreadOffsets } from "../geometry";
import type { Band, Endpoint } from "./types";

export function routeKey(edgeIndex: number, end: "from" | "to"): string {
  return `${edgeIndex}|${end}`;
}

export function spreadEndpoints(endpoints: Endpoint[], gap: number): Map<string, number> {
  const groups = new Map<string, Endpoint[]>();
  for (const endpoint of endpoints) {
    const key = `${endpoint.nodeId}|${endpoint.side}`;
    const list = groups.get(key) ?? [];
    list.push(endpoint);
    groups.set(key, list);
  }
  const offsets = new Map<string, number>();
  for (const list of groups.values()) {
    list.sort((a, b) => {
      const aCenter = centerOf(a.other);
      const bCenter = centerOf(b.other);
      const aValue = a.side === "top" || a.side === "bottom" ? aCenter.x : aCenter.y;
      const bValue = b.side === "top" || b.side === "bottom" ? bCenter.x : bCenter.y;
      return aValue - bValue || a.edgeIndex - b.edgeIndex || a.end.localeCompare(b.end);
    });
    const values = spreadOffsets(list.length, sideLength(list[0].box, list[0].side), gap);
    list.forEach((endpoint, index) =>
      offsets.set(routeKey(endpoint.edgeIndex, endpoint.end), values[index]),
    );
  }
  return offsets;
}

/** The safe lane just after a rank band, in the direction of increasing rank. */
export function laneAfter(band: Band, direction: Direction, gap: number): number {
  const offset = Math.max(6, gap) / 2;
  if (direction === "down") return band.high + offset;
  if (direction === "up") return band.low - offset;
  if (direction === "right") return band.high + offset;
  return band.low - offset;
}

/** The safe lane just before a rank band, in the direction of increasing rank. */
export function laneBefore(band: Band, direction: Direction, gap: number): number {
  const offset = Math.max(6, gap) / 2;
  if (direction === "down") return band.low - offset;
  if (direction === "up") return band.high + offset;
  if (direction === "right") return band.low - offset;
  return band.high + offset;
}

/** Drop duplicate and collinear waypoints, so paths and labels stay clean. */
export function simplifyPoints(points: Point[]): Point[] {
  const spaced: Point[] = [];
  for (const point of points) {
    const last = spaced[spaced.length - 1];
    if (!last || Math.abs(last.x - point.x) > 0.01 || Math.abs(last.y - point.y) > 0.01) {
      spaced.push(point);
    }
  }
  const result: Point[] = [];
  for (let index = 0; index < spaced.length; index++) {
    const previous = result[result.length - 1];
    const current = spaced[index];
    const next = spaced[index + 1];
    const collinear =
      previous &&
      next &&
      ((Math.abs(previous.x - current.x) < 0.01 && Math.abs(current.x - next.x) < 0.01) ||
        (Math.abs(previous.y - current.y) < 0.01 && Math.abs(current.y - next.y) < 0.01));
    if (collinear) continue;
    result.push(current);
  }
  return result;
}

