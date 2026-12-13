/**
 * Turn a document and a layout into SVG. The renderer has no state, no
 * listeners and no parser. All geometry comes from the layout module. Text and
 * URLs are set with textContent/attributes, never innerHTML.
 */
import type { Direction, EdgeDash, EdgeStyle, GraphDoc } from "../model/types";
import { getStart } from "../model/doc";
import type { LayoutResult, NodeBox, TextStyle } from "../layout/contract";
import type { Messages } from "../i18n/types";
import { formatMessage } from "../i18n/format";
import { arrowPath, pathFromPoints } from "./paths";
import { svgElement } from "./shapes";
import { appendIcon, drawNode, estimateTextWidth } from "./nodes";

export { estimateTextWidth } from "./nodes";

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

export interface Metrics {
  style: TextStyle;
  mediaGap: number;
  radius: number;
  icons: Record<string, string[]>;
}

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

export function render(
  doc: GraphDoc,
  layout: LayoutResult,
  options: RenderOptions = {},
): SVGSVGElement {
  const document = activeDocument(options);
  const metrics = metricsOf(options);
  const messages = options.messages;
  const label = messages?.ui?.treeLabel ?? "";
  const title = options.title ?? doc.meta.title ?? label;
  const start = getStart(doc)?.id;

  const svg = svgElement(document, "svg");
  svg.setAttribute("class", "pq-tree-svg");
  svg.setAttribute("xmlns", SVG_NS);
  svg.setAttribute("viewBox", viewBoxOf(layout));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "group");
  if (title) svg.setAttribute("aria-label", title);
  if (options.theme) svg.setAttribute("data-theme", options.theme);
  if (options.direction) svg.setAttribute("data-direction", options.direction);

  if (title) {
    const titleNode = svgElement(document, "title");
    titleNode.textContent = title;
    svg.append(titleNode);
  }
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
      const edgeLabelA11y = messages?.strings?.["a11y.edge"];
      const edgeName = edgeLabelA11y ? formatMessage(edgeLabelA11y, { text: targetText }) : targetText;
      const stubBackTo = messages?.strings?.["loopback.backTo"];
      const labelName = route.stub
        ? stubBackTo
          ? formatMessage(stubBackTo, { text: targetText })
          : `↩ ${targetText}`
        : edge?.label
          ? `${edge.label}. ${edgeName}`
          : edgeName;
      if (labelName) labelGroup.setAttribute("aria-label", labelName);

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
