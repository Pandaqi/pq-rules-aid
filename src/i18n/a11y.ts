import type { GraphNode } from "../model/types";
import type { Messages } from "./types";
import { translate } from "./translate";

const KNOWN_KINDS = new Set(["action", "decision", "end"]);

export function plainText(text: string): string {
  return text.replace(/\*\*\*/g, "").replace(/\*\*/g, "").replace(/\*/g, "").trim();
}

export function kindLabel(messages: Messages, kind: string): string {
  const key = KNOWN_KINDS.has(kind) ? `kind.${kind}` : "kind.custom";
  return translate(messages, key);
}

/**
 * The visible node text, its media alt text and the +N short-view badge must
 * all appear in the accessible name. The renderer and the interaction layer
 * call this one function, so they cannot disagree.
 */
export function nodeAriaLabel(
  messages: Messages | Partial<Messages> | undefined,
  node: GraphNode,
  outcomes: number,
): string {
  const number = node.step ? `${node.step}. ` : "";
  const text = `${number}${plainText(node.text) || node.id}`;
  const extra = node.media?.alt ? ` ${node.media.alt}` : "";
  const hidden = node.briefMore ?? 0;
  const more = hidden > 0 ? ` +${hidden}` : "";
  const template = messages?.strings?.["a11y.node"];
  if (!template) return `${text}${extra}${more}`;
  const table = messages as Messages;
  return translate(table, "a11y.node", {
    text: `${text}${extra}${more}`,
    kind: kindLabel(table, node.kind),
    count: outcomes + hidden,
  });
}
