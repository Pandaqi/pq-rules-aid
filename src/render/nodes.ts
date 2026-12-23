/**
 * Node drawing: one card, its background, media and text, plus the small
 * start and "+N" marks. Geometry comes from the layout; this module only turns
 * boxes into SVG shapes.
 */
import type { GraphDoc, GraphNode } from "../model/types";
import type { NodeBox } from "../layout/contract";
import { mediaReservation } from "../layout/measure";
import { nodeAriaLabel } from "../i18n/a11y";
import { iconPaths, isIconUrl, safeImageUrl } from "./icons";
import { createShape, shapePathData, svgElement } from "./shapes";
import type { Metrics, RenderOptions } from "./types";

let clipCounter = 0;

export function estimateTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const char of text) {
    if ("iljtfr.,:;'!|".includes(char)) units += 0.32;
    else if ("mwMW@%".includes(char)) units += 0.9;
    else if (char === " ") units += 0.3;
    else if (/[A-Z]/.test(char)) units += 0.68;
    else units += 0.55;
  }
  return units * fontSize;
}

function appendImage(
  document: Document,
  parent: SVGElement,
  url: string,
  x: number,
  y: number,
  width: number,
  height: number,
  className: string,
  alt: string | undefined,
  decorative: boolean,
): void {
  const safe = safeImageUrl(url);
  if (!safe) return;
  const image = svgElement(document, "image");
  image.setAttribute("href", safe);
  image.setAttribute("x", String(x));
  image.setAttribute("y", String(y));
  image.setAttribute("width", String(width));
  image.setAttribute("height", String(height));
  image.setAttribute("preserveAspectRatio", "xMidYMid slice");
  image.setAttribute("class", className);
  const text = alt?.trim();
  if (decorative || !text) {
    image.setAttribute("aria-hidden", "true");
  } else {
    image.setAttribute("role", "img");
    image.setAttribute("aria-label", text);
  }
  parent.append(image);
}

export function appendIcon(
  document: Document,
  parent: SVGElement,
  token: string,
  x: number,
  y: number,
  size: number,
  className: string,
  icons: Record<string, string[]> = {},
): void {
  if (isIconUrl(token)) {
    appendImage(document, parent, token, x, y, size, size, className, undefined, true);
    return;
  }
  const paths = icons[token] ?? iconPaths(token);
  if (!paths) return;
  const group = svgElement(document, "g");
  group.setAttribute("class", className);
  group.setAttribute("transform", `translate(${x} ${y}) scale(${size / 24})`);
  group.setAttribute("aria-hidden", "true");
  for (const data of paths) {
    const path = svgElement(document, "path");
    path.setAttribute("d", data);
    path.setAttribute("class", "pq-icon-path");
    group.append(path);
  }
  parent.append(group);
}

function nodeClasses(node: GraphNode, box: NodeBox, known: string[]): string[] {
  const classes = [
    "pq-node",
    known.includes(node.kind) ? `pq-node--${node.kind}` : "pq-node--custom",
  ];
  if (box.pinned) classes.push("is-pinned");
  for (const token of node.classes ?? []) {
    if (/^[A-Za-z][A-Za-z0-9-]*$/.test(token)) classes.push(token);
  }
  return classes;
}

function drawBackground(
  document: Document,
  group: SVGElement,
  box: NodeBox,
  radius: number,
): void {
  const media = box.media;
  if (!media || media.position !== "background" || !media.image) return;
  const safe = safeImageUrl(media.image);
  if (!safe) return;

  const defs = svgElement(document, "defs");
  const clip = svgElement(document, "clipPath");
  const id = `pq-node-clip-${++clipCounter}`;
  clip.setAttribute("id", id);
  const clipPath = svgElement(document, "path");
  clipPath.setAttribute("d", shapePathData(box.w, box.h, box.shape, radius));
  clip.append(clipPath);
  defs.append(clip);
  group.append(defs);

  const image = svgElement(document, "image");
  image.setAttribute("href", safe);
  image.setAttribute("x", "0");
  image.setAttribute("y", "0");
  image.setAttribute("width", String(box.w));
  image.setAttribute("height", String(box.h));
  image.setAttribute("preserveAspectRatio", "xMidYMid slice");
  image.setAttribute("class", "pq-node-bg-image");
  image.setAttribute("clip-path", `url(#${id})`);
  image.setAttribute("aria-hidden", "true");
  group.append(image);

  const overlay = svgElement(document, "rect");
  overlay.setAttribute("class", "pq-node-overlay");
  overlay.setAttribute("width", String(box.w));
  overlay.setAttribute("height", String(box.h));
  overlay.setAttribute("clip-path", `url(#${id})`);
  group.append(overlay);
}

function drawMedia(
  document: Document,
  group: SVGElement,
  box: NodeBox,
  metrics: Metrics,
): void {
  const media = box.media;
  if (!media || media.position === "background") return;
  const reservation = mediaReservation(media);
  if (!reservation) return;
  const width = reservation.width;
  const height = reservation.height;
  const x = reservation.position === "left" ? metrics.style.padX : (box.w - width) / 2;
  const y = reservation.position === "left" ? (box.h - height) / 2 : metrics.style.padY;

  const frame = svgElement(document, "rect");
  frame.setAttribute("class", "pq-node-media-bg");
  frame.setAttribute("x", String(x));
  frame.setAttribute("y", String(y));
  frame.setAttribute("width", String(width));
  frame.setAttribute("height", String(height));
  group.append(frame);

  if (media.image) {
    appendImage(document, group, media.image, x, y, width, height, "pq-node-media", media.alt, false);
  } else if (media.icon) {
    const size = Math.min(24, width, height);
    appendIcon(
      document,
      group,
      media.icon,
      x + (width - size) / 2,
      y + (height - size) / 2,
      size,
      "pq-node-icon",
      metrics.icons,
    );
  }
}

function drawText(
  document: Document,
  group: SVGElement,
  box: NodeBox,
  metrics: Metrics,
): void {
  const style = metrics.style;
  let textLeft = style.padX;
  let textTop = style.padY;
  const reservation = mediaReservation(box.media);
  if (reservation?.position === "left") textLeft += reservation.width + metrics.mediaGap;
  if (reservation?.position === "top") textTop += reservation.height + metrics.mediaGap;
  // Center every line in the space the text owns. A node with a fixed or
  // pinned width then reads as one block, not as left-aligned text in a box.
  const textCenter = (textLeft + (box.w - style.padX)) / 2;

  const text = svgElement(document, "text");
  text.setAttribute("class", "pq-node-text");
  text.setAttribute("text-anchor", "middle");
  const baseline = textTop + style.fontSize * 0.8;
  box.lines.forEach((line, index) => {
    const lineElement = svgElement(document, "tspan");
    lineElement.setAttribute("x", String(textCenter));
    lineElement.setAttribute(
      "y",
      String(baseline + index * style.fontSize * style.lineHeight),
    );
    for (const run of line) {
      if (!run.text) continue;
      if (!run.bold && !run.italic) {
        lineElement.append(document.createTextNode(run.text));
        continue;
      }
      const runElement = svgElement(document, "tspan");
      if (run.bold) runElement.setAttribute("font-weight", "600");
      if (run.italic) runElement.setAttribute("font-style", "italic");
      runElement.append(document.createTextNode(run.text));
      lineElement.append(runElement);
    }
    // A trailing space keeps the visible text and the accessible name in
    // sync when a line wraps; it has no visual effect.
    lineElement.append(document.createTextNode(" "));
    text.append(lineElement);
  });
  group.append(text);
}

/**
 * A cut step looks like a small stack with a tag: there is more behind it.
 * A plus sign and a number read the same in every language. A click on the tag
 * opens those steps.
 */
function drawMore(
  document: Document,
  group: SVGGElement,
  box: NodeBox,
  metrics: Metrics,
  hidden: number,
): void {
  const stack = svgElement(document, "path");
  stack.setAttribute("class", "pq-node-stack");
  stack.setAttribute("d", shapePathData(box.w - 12, box.h, box.shape, metrics.radius));
  stack.setAttribute("transform", "translate(6 6)");
  group.insertBefore(stack, group.querySelector(".pq-node-shape"));

  const fontSize = metrics.style.fontSize * 0.86;
  const text = `+${hidden}`;
  const width = estimateTextWidth(text, fontSize) + 32;
  const height = fontSize + 12;
  const x = box.w - width + 8;
  const y = box.h - height / 2 + 4;
  const badge = svgElement(document, "g");
  badge.setAttribute("class", "pq-node-more");
  badge.setAttribute("aria-hidden", "true");
  const pill = svgElement(document, "rect");
  pill.setAttribute("class", "pq-node-more-bg");
  pill.setAttribute("x", String(x));
  pill.setAttribute("y", String(y));
  pill.setAttribute("width", String(width));
  pill.setAttribute("height", String(height));
  pill.setAttribute("rx", String(height / 2));
  const label = svgElement(document, "text");
  label.setAttribute("class", "pq-node-more-text");
  label.setAttribute("x", String(x + (width - 14) / 2));
  label.setAttribute("y", String(y + height / 2));
  label.setAttribute("text-anchor", "middle");
  label.setAttribute("dominant-baseline", "central");
  label.textContent = text;
  const arrow = svgElement(document, "path");
  arrow.setAttribute("class", "pq-node-more-arrow");
  arrow.setAttribute("d", `M ${x + width - 18} ${y + height / 2 - 2} l 4 4 l 4 -4`);
  badge.append(pill, label, arrow);
  group.append(badge);
  group.classList.add("has-more");
}

export function drawNode(
  document: Document,
  doc: GraphDoc,
  node: GraphNode,
  box: NodeBox,
  options: RenderOptions,
  metrics: Metrics,
  start: string | undefined,
): SVGElement {
  const group = svgElement(document, "g");
  group.setAttribute("class", nodeClasses(node, box, options.kinds ?? ["action", "decision", "end"]).join(" "));
  group.setAttribute("data-node-id", node.id);
  group.setAttribute("data-kind", node.kind);
  group.setAttribute("data-shape", box.shape);
  if (box.pinned) group.setAttribute("data-pinned", "");
  group.setAttribute("transform", `translate(${box.x} ${box.y})`);
  group.setAttribute("role", "button");
  group.setAttribute("tabindex", "-1");
  group.setAttribute("aria-pressed", "false");
  const outcomeCount = doc.edges.filter((edge) => edge.from === node.id).length;
  // The renderer never supplies a language. Without a table it uses the node
  // text, which is already the reader's language.
  group.setAttribute("aria-label", nodeAriaLabel(options.messages, node, outcomeCount));

  // A transparent plate makes the whole node card clickable, not only the
  // painted shape and its text.
  const hit = svgElement(document, "rect");
  hit.setAttribute("class", "pq-node-hit");
  hit.setAttribute("x", "0");
  hit.setAttribute("y", "0");
  hit.setAttribute("width", String(box.w));
  hit.setAttribute("height", String(box.h));
  hit.setAttribute("fill", "transparent");
  hit.setAttribute("pointer-events", "all");
  group.append(hit);

  drawBackground(document, group, box, metrics.radius);

  const custom = options.shapes?.[box.shape];
  if (custom) {
    const path = svgElement(document, "path");
    path.setAttribute("class", "pq-node-shape");
    path.setAttribute("d", custom({ ...box, x: 0, y: 0 }));
    group.append(path);
  } else {
    const shape = createShape(document, box, metrics.radius);
    if (shape) group.append(shape);
  }

  drawMedia(document, group, box, metrics);
  drawText(document, group, box, metrics);

  if (node.step) {
    const size = metrics.style.fontSize * 0.8;
    const tag = svgElement(document, "g");
    tag.setAttribute("class", "pq-node-step");
    tag.setAttribute("aria-hidden", "true");
    const circle = svgElement(document, "circle");
    circle.setAttribute("cx", "2");
    circle.setAttribute("cy", "2");
    circle.setAttribute("r", String(size * 0.95));
    const number = svgElement(document, "text");
    number.setAttribute("x", "2");
    number.setAttribute("y", "2");
    number.setAttribute("text-anchor", "middle");
    number.setAttribute("dominant-baseline", "central");
    number.setAttribute("font-size", String(size));
    number.textContent = String(node.step);
    tag.append(circle, number);
    group.append(tag);
  }

  const hidden = node.briefMore ?? 0;
  if (hidden > 0) drawMore(document, group, box, metrics, hidden);

  const outgoing = hidden > 0 || doc.edges.some((edge) => edge.from === node.id);
  if (!outgoing) group.classList.add("is-end");

  if (options.showStart !== false && node.id === start) {
    group.classList.add("is-start");
    const ring = svgElement(document, "path");
    ring.setAttribute("class", "pq-node-start-ring");
    ring.setAttribute("d", shapePathData(box.w + 6, box.h + 6, box.shape, metrics.radius + 3));
    ring.setAttribute("transform", "translate(-3 -3)");
    group.append(ring);
    const dot = svgElement(document, "circle");
    dot.setAttribute("class", "pq-start-dot");
    dot.setAttribute("cx", "-4");
    dot.setAttribute("cy", "-4");
    dot.setAttribute("r", "4");
    group.append(dot);
  }

  return group;
}
