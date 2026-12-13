/** Orientation helpers. The engine and the router agree on these. */
import type { Direction, Port } from "../../model/types";

export function verticalOffset(direction: Direction): boolean {
  return direction === "down" || direction === "up";
}

export function mirrorRank(direction: Direction): boolean {
  return direction === "up" || direction === "left";
}

export function forwardSide(direction: Direction, from: boolean): Port {
  switch (direction) {
    case "up":
      return from ? "top" : "bottom";
    case "right":
      return from ? "right" : "left";
    case "left":
      return from ? "left" : "right";
    case "down":
    default:
      return from ? "bottom" : "top";
  }
}
