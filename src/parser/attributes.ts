import type {
  Arrow,
  Diagnostic,
  EdgeDash,
  EdgeStyle,
  Media,
  MediaPosition,
  Port,
  Shape,
} from "../model/types";
import {
  isArrow,
  isEdgeDash,
  isEdgeStyle,
  isMediaPosition,
  isPort,
  isShape,
} from "../model/types";
import type { AttrPair } from "./attrs";
import { pushDiagnostic } from "./diagnostics";

const NODE_KEYS = new Set([
  "note",
  "rule",
  "class",
  "kind",
  "shape",
  "image",
  "imageAlt",
  "icon",
  "media",
  "imageWidth",
  "imageHeight",
  "x",
  "y",
  "w",
  "h",
  "group",
  "step",
]);

const EDGE_KEYS = new Set([
  "label",
  "edgeIcon",
  "edgeStyle",
  "edgeDash",
  "arrow",
  "width",
  "fromPort",
  "toPort",
  "labelPos",
  "stub",
]);

const KNOWN_ATTRS = new Map<string, string>(
  [...NODE_KEYS, ...EDGE_KEYS].map((key) => [key.toLowerCase(), key]),
);

/** Heading attribute lines are case-insensitive; unknown keys stay prose. */
export function canonicalAttrKey(key: string): string | undefined {
  return KNOWN_ATTRS.get(key.toLowerCase());
}

const KIND_PATTERN = /^[a-z][a-z0-9-]{0,23}$/;
const TOKEN_PATTERN = /^[a-z][a-z0-9-]*$/;
const URL_SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

export interface AttrSink {
  line: number;
  column: number;
  diagnostics: Diagnostic[];
}

export interface ParsedEdgeAttrs {
  label?: string;
  icon?: string;
  style?: EdgeStyle;
  dash?: EdgeDash;
  arrow?: Arrow;
  width?: number;
  ports?: { from: Port; to: Port };
  labelPos?: number;
  stub?: boolean;
  extra: Record<string, string>;
}

export interface ParsedNodeAttrs {
  note?: string;
  rule?: string;
  group?: string;
  step?: number;
  classes?: string[];
  kind?: string;
  shape?: Shape;
  media?: Media;
  pos?: { x: number; y: number };
  size?: { w: number; h: number };
  extra: Record<string, string>;
  edge: ParsedEdgeAttrs;
}

export function emptyEdgeAttrs(): ParsedEdgeAttrs {
  return { extra: {} };
}

/** Only http(s), data:image and relative URLs reach an <image>. */
export function safeImageUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const match = URL_SCHEME.exec(trimmed);
  if (!match) return trimmed;
  const scheme = match[1].toLowerCase();
  if (scheme === "http" || scheme === "https") return trimmed;
  if (scheme === "data" && /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml)[;,]/.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function iconValue(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (URL_SCHEME.test(trimmed)) return safeImageUrl(trimmed);
  return TOKEN_PATTERN.test(trimmed) ? trimmed : undefined;
}

function numeric(value: string): number | undefined {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function clamp(value: string, minimum: number, maximum: number): number | undefined {
  const number = numeric(value);
  if (number === undefined) return undefined;
  return Math.min(maximum, Math.max(minimum, Math.round(number)));
}

export function parseEdgeAttrs(pairs: AttrPair[], sink: AttrSink): ParsedEdgeAttrs {
  const edge: ParsedEdgeAttrs = emptyEdgeAttrs();
  let fromPort: Port | undefined;
  let toPort: Port | undefined;

  for (const { key, value } of pairs) {
    switch (key) {
      case "label":
        edge.label = value;
        break;
      case "edgeIcon": {
        const icon = iconValue(value);
        if (icon) edge.icon = icon;
        else pushDiagnostic(sink.diagnostics, "W_BAD_URL", sink.line, sink.column, { value });
        break;
      }
      case "edgeStyle":
        if (isEdgeStyle(value)) edge.style = value;
        else {
          edge.extra[key] = value;
          pushDiagnostic(sink.diagnostics, "W_UNKNOWN_EDGE", sink.line, sink.column, { value });
        }
        break;
      case "edgeDash":
        if (isEdgeDash(value)) edge.dash = value;
        else {
          edge.extra[key] = value;
          pushDiagnostic(sink.diagnostics, "W_UNKNOWN_EDGE", sink.line, sink.column, { value });
        }
        break;
      case "arrow":
        if (isArrow(value)) edge.arrow = value;
        else {
          edge.extra[key] = value;
          pushDiagnostic(sink.diagnostics, "W_UNKNOWN_EDGE", sink.line, sink.column, { value });
        }
        break;
      case "width": {
        const width = clamp(value, 1, 8);
        if (width !== undefined) edge.width = width;
        break;
      }
      case "labelPos": {
        const position = numeric(value);
        if (position !== undefined) edge.labelPos = Math.min(1, Math.max(0, position));
        break;
      }
      case "fromPort":
        if (isPort(value)) fromPort = value;
        else pushDiagnostic(sink.diagnostics, "W_UNKNOWN_EDGE", sink.line, sink.column, { value });
        break;
      case "toPort":
        if (isPort(value)) toPort = value;
        else pushDiagnostic(sink.diagnostics, "W_UNKNOWN_EDGE", sink.line, sink.column, { value });
        break;
      case "stub":
        if (value === "true" || value === "yes" || value === "1") edge.stub = true;
        else if (value === "false" || value === "no" || value === "0") edge.stub = false;
        break;
      default:
        if (NODE_KEYS.has(key)) {
          edge.extra[key] = value;
        } else {
          edge.extra[key] = value;
          pushDiagnostic(sink.diagnostics, "W_UNKNOWN_ATTR", sink.line, sink.column, { key });
        }
    }
  }

  if ((fromPort && fromPort !== "auto") || (toPort && toPort !== "auto")) {
    edge.ports = { from: fromPort ?? "auto", to: toPort ?? "auto" };
  }
  return edge;
}

export function parseNodeAttrs(pairs: AttrPair[], sink: AttrSink): ParsedNodeAttrs {
  const node: ParsedNodeAttrs = { extra: {}, edge: emptyEdgeAttrs() };
  let image: string | undefined;
  let alt: string | undefined;
  let icon: string | undefined;
  let position: MediaPosition | undefined;
  let imageWidth: number | undefined;
  let imageHeight: number | undefined;
  let x: number | undefined;
  let y: number | undefined;
  let width: number | undefined;
  let height: number | undefined;

  for (const { key, value } of pairs) {
    if (EDGE_KEYS.has(key)) continue;
    switch (key) {
      case "note":
        node.note = value;
        break;
      case "rule":
        node.rule = value;
        break;
      case "step":
        if (/^[1-9]\d?$/.test(value)) node.step = Number(value);
        break;
      case "group":
        node.group = value;
        break;
      case "class":
        node.classes = value.split(/\s+/).filter(Boolean);
        break;
      case "kind":
        if (KIND_PATTERN.test(value)) node.kind = value;
        else pushDiagnostic(sink.diagnostics, "W_BAD_KIND", sink.line, sink.column, { value });
        break;
      case "shape":
        if (isShape(value)) node.shape = value;
        else {
          node.extra[key] = value;
          pushDiagnostic(sink.diagnostics, "W_UNKNOWN_SHAPE", sink.line, sink.column, { value });
        }
        break;
      case "image": {
        const safe = safeImageUrl(value);
        if (safe) image = safe;
        else pushDiagnostic(sink.diagnostics, "W_BAD_URL", sink.line, sink.column, { value });
        break;
      }
      case "imageAlt":
        alt = value;
        break;
      case "icon": {
        const iconToken = iconValue(value);
        if (iconToken) icon = iconToken;
        else pushDiagnostic(sink.diagnostics, "W_BAD_URL", sink.line, sink.column, { value });
        break;
      }
      case "media":
        if (isMediaPosition(value)) position = value;
        break;
      case "imageWidth":
        imageWidth = clamp(value, 8, 1024);
        break;
      case "imageHeight":
        imageHeight = clamp(value, 8, 1024);
        break;
      case "x":
        x = numeric(value);
        break;
      case "y":
        y = numeric(value);
        break;
      case "w":
        width = clamp(value, 40, 800);
        break;
      case "h":
        height = clamp(value, 40, 800);
        break;
      default:
        node.extra[key] = value;
        pushDiagnostic(sink.diagnostics, "W_UNKNOWN_ATTR", sink.line, sink.column, { key });
    }
  }

  if (image || icon || position || alt !== undefined || imageWidth !== undefined || imageHeight !== undefined) {
    const media: Media = { position: position ?? "left" };
    if (image) media.image = image;
    if (icon) media.icon = icon;
    if (alt !== undefined) media.alt = alt;
    if (imageWidth !== undefined) media.width = imageWidth;
    if (imageHeight !== undefined) media.height = imageHeight;
    node.media = media;
  }
  if (x !== undefined && y !== undefined) node.pos = { x: Math.round(x), y: Math.round(y) };
  if (width !== undefined && height !== undefined) node.size = { w: width, h: height };

  node.edge = parseEdgeAttrs(
    pairs.filter((pair) => EDGE_KEYS.has(pair.key)),
    sink,
  );
  return node;
}

/** Edge attribute values as written text, used when a root keeps edge keys. */
export function edgeAttrsRecord(edge: ParsedEdgeAttrs): Record<string, string> {
  const record: Record<string, string> = {};
  if (edge.label !== undefined) record.label = edge.label;
  if (edge.icon !== undefined) record.edgeIcon = edge.icon;
  if (edge.style !== undefined) record.edgeStyle = edge.style;
  if (edge.dash !== undefined) record.edgeDash = edge.dash;
  if (edge.arrow !== undefined) record.arrow = edge.arrow;
  if (edge.width !== undefined) record.width = String(edge.width);
  if (edge.ports) {
    record.fromPort = edge.ports.from;
    record.toPort = edge.ports.to;
  }
  if (edge.labelPos !== undefined) record.labelPos = String(edge.labelPos);
  return record;
}
