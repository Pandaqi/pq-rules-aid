import type { GraphEdge, GraphNode } from "../model/types";
import type { Messages } from "../i18n/types";
import { translate } from "../i18n/translate";

const KNOWN_KINDS = new Set(["action", "decision", "end"]);

export function plainText(text: string): string {
  return text.replace(/\*\*\*/g, "").replace(/\*\*/g, "").replace(/\*/g, "").trim();
}

export function kindLabel(messages: Messages, kind: string): string {
  const key = KNOWN_KINDS.has(kind) ? `kind.${kind}` : "kind.custom";
  return translate(messages, key);
}

export function nodeAriaLabel(messages: Messages, node: GraphNode, outcomes: number): string {
  const text = plainText(node.text) || node.id;
  const extra = node.media?.alt ? ` ${node.media.alt}` : "";
  const more = node.briefMore
    ? ` ${translate(messages, "brief.more", { count: node.briefMore })}`
    : "";
  return translate(messages, "a11y.node", {
    text: `${text}${extra}${more}`,
    kind: kindLabel(messages, node.kind),
    count: outcomes,
  });
}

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
