import type { Box } from "../model/doc";
import type { GraphDoc } from "../model/types";
import type { GroupBox, NodeBox } from "./contract";

/**
 * Group boxes are visual annotations. Positions come from the final node
 * boxes, so groups never move a node or change a rank. The top padding has
 * room for the label. Overlapping groups are allowed.
 */
export function groupBoxes(
  doc: GraphDoc,
  boxes: Map<string, NodeBox>,
  groupPadding: number,
  fontSize: number,
): GroupBox[] {
  const order: string[] = [];
  const members = new Map<string, NodeBox[]>();
  for (const node of doc.nodes) {
    if (!node.group) continue;
    const box = boxes.get(node.id);
    if (!box) continue;
    if (!members.has(node.group)) {
      members.set(node.group, []);
      order.push(node.group);
    }
    members.get(node.group)?.push(box);
  }

  const labelRoom = Math.round(fontSize * 1.1) + 6;
  const result: GroupBox[] = [];
  for (const label of order) {
    const list = members.get(label) ?? [];
    if (!list.length) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const box of list) {
      minX = Math.min(minX, box.x);
      minY = Math.min(minY, box.y);
      maxX = Math.max(maxX, box.x + box.w);
      maxY = Math.max(maxY, box.y + box.h);
    }
    result.push({
      id: `group:${label}`,
      x: minX - groupPadding,
      y: minY - groupPadding - labelRoom,
      w: maxX - minX + groupPadding * 2,
      h: maxY - minY + groupPadding * 2 + labelRoom,
      label,
    });
  }
  return result;
}

export function boxesOf(map: Map<string, NodeBox>): Map<string, Box> {
  const result = new Map<string, Box>();
  for (const [id, box] of map) result.set(id, { x: box.x, y: box.y, w: box.w, h: box.h });
  return result;
}
