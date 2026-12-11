/**
 * A host layout engine: rings by breadth-first depth. It is an example, not
 * part of the library. It proves that `LayoutEngine` is enough for a layout
 * that is not layered and not manual.
 */
import type { LayoutContext, LayoutEngine, LayoutResult, NodeBox } from "../../src/layout/contract";
import type { GraphDoc, NodeId } from "../../src/model/types";

function depthMap(doc: GraphDoc): Map<NodeId, number> {
  const targets = new Set(doc.edges.map((edge) => edge.to));
  const firstSource = doc.nodes.find((node) => !targets.has(node.id))?.id;
  const named = doc.meta.start && doc.nodes.some((node) => node.id === doc.meta.start)
    ? doc.meta.start
    : undefined;
  const start = named ?? firstSource ?? doc.nodes[0]?.id;
  const depth = new Map<NodeId, number>();
  if (!start) return depth;
  const queue: NodeId[] = [start];
  depth.set(start, 0);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const edge of doc.edges) {
      if (edge.from !== current || depth.has(edge.to)) continue;
      depth.set(edge.to, (depth.get(current) ?? 0) + 1);
      queue.push(edge.to);
    }
  }
  for (const node of doc.nodes) if (!depth.has(node.id)) depth.set(node.id, 1);
  return depth;
}

function boxOf(node: GraphDoc["nodes"][number], context: LayoutContext, level: number) {
  const options = context.options;
  const style = {
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
    fontWeight: options.fontWeight,
    lineHeight: options.lineHeight,
    padX: options.padX,
    padY: options.padY,
  };
  const textWidth = context.measure(node.text, style);
  const width = Math.max(
    options.minNodeWidth,
    Math.min(options.maxNodeWidth, Math.round(textWidth + options.padX * 2)),
  );
  const rows = Math.max(1, Math.ceil((textWidth + options.padX * 2) / options.maxNodeWidth));
  const height = Math.round(options.padY * 2 + rows * options.fontSize * options.lineHeight);
  const box: NodeBox = {
    id: node.id,
    x: 0,
    y: 0,
    w: width,
    h: height,
    lines: [[{ text: node.text, bold: false, italic: false }]],
    kind: node.kind,
    shape: node.shape ?? "rounded",
    pinned: false,
  };
  return { box, level };
}

export const radialEngine: LayoutEngine = {
  id: "radial",
  layout(doc: GraphDoc, context: LayoutContext): LayoutResult {
    const options = context.options;
    const depth = depthMap(doc);
    const rings = new Map<number, string[]>();
    const boxes = new Map<NodeId, NodeBox>();
    const measured = new Map<NodeId, NodeBox>();
    for (const node of doc.nodes) {
      const level = depth.get(node.id) ?? 0;
      const box = boxOf(node, context, level).box;
      measured.set(node.id, box);
      const ring = rings.get(level) ?? [];
      ring.push(node.id);
      rings.set(level, ring);
    }

    const ringGap = options.maxNodeWidth + options.rankGap;
    for (const [level, ids] of [...rings.entries()].sort((a, b) => a[0] - b[0])) {
      ids.sort();
      const radius = level * ringGap;
      ids.forEach((id, index) => {
        const box = measured.get(id);
        if (!box) return;
        const angle = ids.length === 1 ? 0 : (index / ids.length) * Math.PI * 2 - Math.PI / 2;
        const cx = Math.cos(angle) * radius;
        const cy = Math.sin(angle) * radius;
        box.x = Math.round((cx - box.w / 2) * 100) / 100;
        box.y = Math.round((cy - box.h / 2) * 100) / 100;
        boxes.set(id, box);
      });
    }

    const routes = doc.edges
      .filter((edge) => boxes.has(edge.from) && boxes.has(edge.to))
      .map((edge) => {
        const from = boxes.get(edge.from)!;
        const to = boxes.get(edge.to)!;
        return {
          id: edge.id,
          from: edge.from,
          to: edge.to,
          points: [
            { x: from.x + from.w / 2, y: from.y + from.h / 2 },
            { x: to.x + to.w / 2, y: to.y + to.h / 2 },
          ],
          back: false,
          style: edge.style ?? options.edgeStyle,
        };
      });

    let minX = 0;
    let minY = 0;
    let maxX = 0;
    let maxY = 0;
    for (const box of boxes.values()) {
      minX = Math.min(minX, box.x);
      minY = Math.min(minY, box.y);
      maxX = Math.max(maxX, box.x + box.w);
      maxY = Math.max(maxY, box.y + box.h);
    }
    const padding = options.padding;
    return {
      boxes,
      routes,
      bounds: {
        x: minX - padding,
        y: minY - padding,
        w: maxX - minX + padding * 2,
        h: maxY - minY + padding * 2,
      },
    };
  },
};

export default radialEngine;
