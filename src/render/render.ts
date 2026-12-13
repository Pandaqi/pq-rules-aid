/**
 * M3: turn a document and a layout into SVG. The renderer has no state, no
 * listeners and no parser. All geometry comes from M2. Text and URLs are set
 * with textContent/attributes, never innerHTML.
 */
import type { Direction, EdgeDash, EdgeStyle, GraphDoc, GraphNode, Shape } from "../model/types";
import { getStart } from "../model/doc";
import type { LayoutResult, NodeBox, TextStyle } from "../layout/contract";
import { mediaReservation } from "../layout/measure";
import type { Messages } from "../i18n/types";
import { en } from "../i18n/messages/en";
import { iconPaths, isIconUrl, safeImageUrl } from "./icons";
import { createShape, shapePathData, svgElement } from "./shapes";
import { arrowPath, pathFromPoints } from "./paths";
import { formatMessage } from "../i18n/format";

const SVG_NS = "http://www.w3.org/2000/svg";

const DEFAULT_TEXT_STYLE: TextStyle = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 15,
  fontWeight: 500,
  lineHeight: 1.35,
  padX: 14,
  padY: 12,
};

export interface RenderOptions {
  /** Accessible name and <title>. Defaults to meta.title or the UI label. */
  title?: string;
  description?: string;
  /** Default true. */
  showStart?: boolean;
  /**
   * Custom shape path data by shape name. The path is drawn in node-local
   * coordinates: (0,0) is the top-left corner of the box.
   */
  shapes?: Record<string, (box: NodeBox) => string>;
  /** Custom icon tokens, drawn on the 24×24 grid. A token can also be an image URL. */
  icons?: Record<string, string | string[]>;
  theme?: string;
  messages?: Partial<Messages>;
  /** Test and iframe hook. Defaults to globalThis.document. */
  document?: Document;
  /** Must match the text style that the layout measured with. */
  textStyle?: TextStyle;
  mediaGap?: number;
  /** Corner radius for rounded shapes, before CSS overrides it. */
  radius?: number;
  /** Kinds the preset knows. Other kinds get pq-node--custom. */
  kinds?: string[];
  direction?: Direction;
}

interface Metrics {
  style: TextStyle;
  mediaGap: number;
  radius: number;
  icons: Record<string, string[]>;
}

let clipCounter = 0;

function activeDocument(options: RenderOptions): Document {
  const found = options.document ?? (globalThis as { document?: Document }).document;
  if (!found) {
    throw new Error("@pandaqi/pq-gametrees: render() needs a document.");
  }
  return found;
}

function metricsOf(options: RenderOptions): Metrics {
  const icons: Record<string, string[]> = {};
  for (const [token, value] of Object.entries(options.icons ?? {})) {
    icons[token] = Array.isArray(value) ? value : [value];
  }
  return {
    style: { ...DEFAULT_TEXT_STYLE, ...options.textStyle },
    mediaGap: options.mediaGap ?? 8,
    radius: options.radius ?? 8,
    icons,
  };
}

function viewBoxOf(layout: LayoutResult): string {
  const { x, y, w, h } = layout.bounds;
  return `${x} ${y} ${Math.max(1, w)} ${Math.max(1, h)}`;
}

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

function appendIcon(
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

function drawNode(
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
  const text = node.text.replace(/\*\*\*/g, "").replace(/\*\*/g, "").replace(/\*/g, "");
  const kindLabel =
    options.messages?.strings?.[`kind.${node.kind}`] ??
    en.strings[`kind.${node.kind}`] ??
    (node.kind === "action" || node.kind === "decision" || node.kind === "end"
      ? node.kind
      : "Step");
  const nodeTemplate = options.messages?.strings?.["a11y.node"] ?? en.strings["a11y.node"];
  const alt = node.media?.alt ? ` ${node.media.alt}` : "";
  group.setAttribute(
    "aria-label",
    formatMessage(nodeTemplate, {
      text: `${text}${alt}`,
      kind: kindLabel,
      count: outcomeCount,
    }),
  );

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

  if (node.briefMore && node.briefMore > 0) {
    const fontSize = metrics.style.fontSize * 0.72;
    const moreTemplate = options.messages?.strings?.["brief.more"] ?? en.strings["brief.more"];
    const moreText = formatMessage(moreTemplate, { count: node.briefMore });
    const badgeWidth = Math.min(box.w - 8, estimateTextWidth(moreText, fontSize) + 14);
    const badgeHeight = fontSize + 8;
    const badge = svgElement(document, "g");
    badge.setAttribute("class", "pq-node-more");
    badge.setAttribute("aria-hidden", "true");
    const pill = svgElement(document, "rect");
    pill.setAttribute("class", "pq-node-more-bg");
    pill.setAttribute("x", String(box.w - badgeWidth - 4));
    pill.setAttribute("y", String(box.h - badgeHeight - 4));
    pill.setAttribute("width", String(badgeWidth));
    pill.setAttribute("height", String(badgeHeight));
    pill.setAttribute("rx", String(badgeHeight / 2));
    const label = svgElement(document, "text");
    label.setAttribute("class", "pq-node-more-text");
    label.setAttribute("x", String(box.w - badgeWidth / 2 - 4));
    label.setAttribute("y", String(box.h - badgeHeight / 2 - 2));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("dominant-baseline", "central");
    label.textContent = moreText;
    badge.append(pill, label);
    group.append(badge);
    group.classList.add("has-more");
  }

  const outgoing = doc.edges.some((edge) => edge.from === node.id);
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

export function render(
  doc: GraphDoc,
  layout: LayoutResult,
  options: RenderOptions = {},
): SVGSVGElement {
  const document = activeDocument(options);
  const metrics = metricsOf(options);
  const messages = options.messages;
  const label = messages?.ui?.treeLabel ?? en.ui.treeLabel;
  const title = options.title ?? doc.meta.title ?? label;
  const start = getStart(doc)?.id;

  const svg = svgElement(document, "svg");
  svg.setAttribute("class", "pq-tree-svg");
  svg.setAttribute("xmlns", SVG_NS);
  svg.setAttribute("viewBox", viewBoxOf(layout));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "group");
  svg.setAttribute("aria-label", title);
  if (options.theme) svg.setAttribute("data-theme", options.theme);
  if (options.direction) svg.setAttribute("data-direction", options.direction);

  const titleNode = svgElement(document, "title");
  titleNode.textContent = title;
  svg.append(titleNode);
  if (options.description) {
    const desc = svgElement(document, "desc");
    desc.textContent = options.description;
    svg.append(desc);
  }

  const groupsLayer = svgElement(document, "g");
  groupsLayer.setAttribute("class", "pq-groups");
  groupsLayer.setAttribute("aria-hidden", "true");
  for (const group of layout.groups ?? []) {
    const groupElement = svgElement(document, "g");
    groupElement.setAttribute("class", "pq-group");
    groupElement.setAttribute("data-group", group.id);
    const rect = svgElement(document, "rect");
    rect.setAttribute("x", String(group.x));
    rect.setAttribute("y", String(group.y));
    rect.setAttribute("width", String(group.w));
    rect.setAttribute("height", String(group.h));
    rect.setAttribute("rx", "10");
    rect.setAttribute("class", "pq-group-box");
    const text = svgElement(document, "text");
    text.setAttribute("class", "pq-group-label");
    text.setAttribute("x", String(group.x + 10));
    text.setAttribute("y", String(group.y + metrics.style.fontSize + 4));
    text.textContent = group.label;
    groupElement.append(rect, text);
    groupsLayer.append(groupElement);
  }
  svg.append(groupsLayer);

  const edgesById = new Map(doc.edges.map((edge) => [edge.id, edge]));
  const edgeLayer = svgElement(document, "g");
  edgeLayer.setAttribute("class", "pq-edges");
  // Labels live above every line, so a later edge can never cover a pill.
  const labelLayer = svgElement(document, "g");
  labelLayer.setAttribute("class", "pq-edge-labels");
  for (const route of layout.routes) {
    const edge = edgesById.get(route.id);
    const style = (edge?.style ?? route.style) as EdgeStyle;
    const dash: EdgeDash = edge?.dash ?? (route.back ? "dashed" : "solid");
    const arrow = edge?.arrow ?? "end";

    const group = svgElement(document, "g");
    group.setAttribute(
      "class",
      `pq-edge${route.back ? " is-back" : ""}${route.stub ? " is-stub" : ""}`,
    );
    group.setAttribute("data-edge-id", route.id);
    group.setAttribute("data-edge-from", route.from);
    group.setAttribute("data-edge-to", route.to);
    group.setAttribute("data-style", style);
    group.setAttribute("data-dash", dash);
    group.setAttribute("data-arrow", arrow);

    const path = svgElement(document, "path");
    path.setAttribute("class", "pq-edge-path");
    path.setAttribute("d", pathFromPoints(route.points, style));
    path.setAttribute("pathLength", "1");
    // A wide invisible copy makes the thin line easy to click and inspect.
    const hit = path.cloneNode(false) as SVGPathElement;
    hit.setAttribute("class", "pq-edge-hit");
    hit.removeAttribute("stroke-dasharray");
    hit.removeAttribute("pathLength");
    if (edge?.width !== undefined) {
      path.style.setProperty("--pq-edge-width", String(edge.width));
    }
    group.append(path, hit);

    if (arrow !== "none") {
      const end = svgElement(document, "path");
      end.setAttribute("class", "pq-edge-arrow");
      end.setAttribute("d", arrowPath(route.points, true, 9, style));
      group.append(end);
    }
    if (arrow === "both") {
      const begin = svgElement(document, "path");
      begin.setAttribute("class", "pq-edge-arrow");
      begin.setAttribute("d", arrowPath(route.points, false, 9, style));
      group.append(begin);
    }

    if (route.label && (route.stub || edge?.label || route.icon !== undefined || edge?.icon !== undefined)) {
      const labelText = route.stub ? (route.stubText ?? edge?.label ?? "") : (edge?.label ?? "");
      const fontSize = metrics.style.fontSize * 0.85;
      const icon = route.stub ? undefined : (route.icon ?? edge?.icon);
      const iconSize = 14;
      const textWidth = estimateTextWidth(labelText, fontSize);
      const width = Math.max(24, textWidth + (icon ? iconSize + 4 : 0) + 16);
      const height = fontSize + 10;
      const labelGroup = svgElement(document, "g");
      labelGroup.setAttribute("class", `pq-edge-label${route.stub ? " is-stub-label" : ""}`);
      labelGroup.setAttribute("transform", `translate(${route.label.x} ${route.label.y})`);
      labelGroup.setAttribute("data-edge-label-to", route.to);
      labelGroup.setAttribute("role", "button");
      labelGroup.setAttribute("tabindex", "-1");
      const targetNode = doc.nodes.find((node) => node.id === route.to);
      const targetText = (targetNode?.text ?? route.to).replace(/\*\*\*/g, "").replace(/\*\*/g, "").replace(/\*/g, "");
      const edgeLabelA11y =
        messages?.strings?.["a11y.edge"] ?? en.strings["a11y.edge"] ?? "Go to {text}.";
      const edgeName = formatMessage(edgeLabelA11y, { text: targetText });
      const stubBackTo =
        messages?.strings?.["loopback.backTo"] ?? en.strings["loopback.backTo"] ?? "Back to {text}.";
      labelGroup.setAttribute(
        "aria-label",
        route.stub ? formatMessage(stubBackTo, { text: targetText }) : edge?.label ? `${edge.label}. ${edgeName}` : edgeName,
      );

      const hit = svgElement(document, "rect");
      hit.setAttribute("class", "pq-edge-label-hit");
      hit.setAttribute("x", String(-width / 2 - 6));
      hit.setAttribute("y", String(-height / 2 - 6));
      hit.setAttribute("width", String(width + 12));
      hit.setAttribute("height", String(height + 12));
      hit.setAttribute("rx", String((height + 12) / 2));
      labelGroup.append(hit);

      const pill = svgElement(document, "rect");
      pill.setAttribute("x", String(-width / 2));
      pill.setAttribute("y", String(-height / 2));
      pill.setAttribute("width", String(width));
      pill.setAttribute("height", String(height));
      pill.setAttribute("rx", String(height / 2));
      pill.setAttribute("class", "pq-edge-label-bg");
      labelGroup.append(pill);

      if (icon) {
        appendIcon(
          document,
          labelGroup,
          icon,
          -width / 2 + 8,
          -iconSize / 2,
          iconSize,
          "pq-edge-icon",
          metrics.icons,
        );
      }

      const text = svgElement(document, "text");
      text.setAttribute("class", "pq-edge-label-text");
      text.setAttribute("x", String(icon ? -width / 2 + 8 + iconSize + 4 : 0));
      text.setAttribute("y", "0");
      text.setAttribute("text-anchor", icon ? "start" : "middle");
      text.setAttribute("dominant-baseline", "central");
      text.textContent = labelText;
      labelGroup.append(text);
      labelLayer.append(labelGroup);
    }

    edgeLayer.append(group);
  }
  svg.append(edgeLayer, labelLayer);

  const nodeLayer = svgElement(document, "g");
  nodeLayer.setAttribute("class", "pq-nodes");
  for (const node of doc.nodes) {
    const box = layout.boxes.get(node.id);
    if (box) nodeLayer.append(drawNode(document, doc, node, box, options, metrics, start));
  }
  svg.append(nodeLayer);
  return svg;
}
