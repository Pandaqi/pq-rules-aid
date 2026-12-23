import type { GraphEdge, GraphNode } from "../model/types";
import type { Messages } from "../i18n/types";
import { translate } from "../i18n/translate";
import { plainText } from "../i18n/a11y";

export { kindLabel, nodeAriaLabel, plainText } from "../i18n/a11y";

export function edgeAriaLabel(
  messages: Messages,
  target: GraphNode | undefined,
  label: string | undefined,
): string {
  const base = translate(messages, "a11y.edge", {
    text: plainText(target?.text ?? target?.id ?? ""),
  });
  return label ? `${label}. ${base}` : base;
}

/** The label on a walk choice: explicit label, else the target text. */
export function choiceLabel(
  messages: Messages,
  edge: GraphEdge,
  target: GraphNode | undefined,
  count: number,
): string {
  if (edge.label?.trim()) return edge.label;
  if (count === 1) return translate(messages, "walk.continue");
  return plainText(target?.text ?? target?.id ?? "");
}

/** The step text as shown in panels, with its number when it has one. */
export function numbered(node: GraphNode): string {
  const text = plainText(node.text) || node.id;
  return node.step ? `${node.step}. ${text}` : text;
}
