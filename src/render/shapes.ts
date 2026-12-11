import type { Shape } from "../model/types";
import type { NodeBox } from "../layout/contract";

const SVG_NS = "http://www.w3.org/2000/svg";

export function svgElement<K extends keyof SVGElementTagNameMap>(
  document: Document,
  tag: K,
): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, tag) as SVGElementTagNameMap[K];
}

function chamferPath(width: number, height: number): string {
  const cut = Math.max(2, Math.min(10, width / 3, height / 3));
  return [
    `M ${cut} 0`,
    `H ${width - cut}`,
    `L ${width} ${cut}`,
    `V ${height - cut}`,
    `L ${width - cut} ${height}`,
    `H ${cut}`,
    `L 0 ${height - cut}`,
    `V ${cut}`,
    "Z",
  ].join(" ");
}

export function shapePathData(width: number, height: number, shape: Shape, radius: number): string {
  switch (shape) {
    case "chamfer":
      return chamferPath(width, height);
    case "diamond":
      return `M ${width / 2} 0 L ${width} ${height / 2} L ${width / 2} ${height} L 0 ${height / 2} Z`;
    case "ellipse": {
      const rx = width / 2;
      const ry = height / 2;
      return [
        `M ${rx} 0`,
        `A ${rx} ${ry} 0 1 1 ${rx} ${height}`,
        `A ${rx} ${ry} 0 1 1 ${rx} 0`,
        "Z",
      ].join(" ");
    }
    case "pill": {
      const r = height / 2;
      const clamped = Math.min(r, width / 2);
      return roundedPath(width, height, clamped);
    }
    case "rounded":
      return roundedPath(width, height, Math.min(radius, width / 2, height / 2));
    case "none":
    default:
      return `M 0 0 H ${width} V ${height} H 0 Z`;
  }
}

function roundedPath(width: number, height: number, radius: number): string {
  const r = Math.max(0, radius);
  return [
    `M ${r} 0`,
    `H ${width - r}`,
    `A ${r} ${r} 0 0 1 ${width} ${r}`,
    `V ${height - r}`,
    `A ${r} ${r} 0 0 1 ${width - r} ${height}`,
    `H ${r}`,
    `A ${r} ${r} 0 0 1 0 ${height - r}`,
    `V ${r}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    "Z",
  ].join(" ");
}

/**
 * The visible shape, drawn in node-local coordinates (0,0 is the box corner).
 * A custom `shapes` override in `render` replaces this with a path.
 */
export function createShape(
  document: Document,
  box: NodeBox,
  radius: number,
): SVGElement | null {
  if (box.shape === "none") return null;
  const element = svgElement(document, "path");
  element.setAttribute("class", "pq-node-shape");
  element.setAttribute("d", shapePathData(box.w, box.h, box.shape, radius));
  return element;
}
