import type { GraphDoc, GraphNode, NodeId } from "../../model/types";
import { getStart, nodeById } from "../../model/doc";
import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import { h } from "../dom";
import { kindLabel, plainText } from "../text";

/**
 * The accessible outline. It is also the List view: a nested list of every
 * node with its kind, media alt, note and labeled edges. Cycles are shown as
 * links, never expanded twice.
 */
export function createOutline(
  document: Document,
  doc: GraphDoc,
  messages: Messages,
  onSelect: (id: NodeId) => void,
): HTMLElement {
  const nav = h(document, "nav", "pq-outline");
  nav.setAttribute("aria-label", translate(messages, "a11y.outline"));
  const list = h(document, "ul", "pq-outline-list");
  nav.append(list);

  const visited = new Set<NodeId>();
  const start = getStart(doc)?.id;

  const row = (node: GraphNode, edgeLabel?: string): HTMLElement => {
    const item = h(document, "li", "pq-outline-item");
    const line = h(document, "div", "pq-outline-line");
    const button = h(document, "button", "pq-outline-row");
    button.type = "button";
    button.dataset.nodeId = node.id;
    button.addEventListener("click", () => onSelect(node.id));

    const kind = h(document, "span", "pq-outline-kind", kindLabel(messages, node.kind));
    const title = h(document, "span", "pq-outline-title", plainText(node.text) || node.id);
    button.append(kind, title);
    if (node.id === start) {
      button.append(h(document, "span", "pq-outline-badge", translate(messages, "list.start")));
    }
    if (edgeLabel) {
      button.append(
        h(
          document,
          "span",
          "pq-outline-edge",
          translate(messages, "list.edge", { label: edgeLabel }),
        ),
      );
    }
    line.append(button);
    item.append(line);

    if (node.media?.alt) {
      item.append(h(document, "p", "pq-outline-media", node.media.alt));
    }
    if (node.note?.trim()) {
      const note = plainText(node.note).split(/(?<=[.!?])\s/)[0] ?? "";
      item.append(
        h(
          document,
          "p",
          "pq-outline-note",
          translate(messages, "list.note", { note }),
        ),
      );
    }

    const outgoing = doc.edges.filter(
      (edge) => edge.from === node.id && edge.to !== node.id && !edge.sequence,
    );
    if (outgoing.length) {
      const nested = h(document, "ul", "pq-outline-children");
      const seenTargets = new Set<NodeId>();
      for (const edge of outgoing) {
        if (seenTargets.has(edge.to)) continue;
        seenTargets.add(edge.to);
        const target = nodeById(doc, edge.to);
        if (!target) continue;
        if (visited.has(target.id)) {
          nested.append(linkItem(target, edge.label));
          continue;
        }
        visited.add(target.id);
        nested.append(row(target, edge.label));
      }
      item.append(nested);
    }
    return item;
  };

  const linkItem = (node: GraphNode, label?: string): HTMLElement => {
    const item = h(document, "li", "pq-outline-link");
    const button = h(document, "button", "pq-outline-row");
    button.type = "button";
    button.dataset.nodeId = node.id;
    button.addEventListener("click", () => onSelect(node.id));
    button.append(
      h(document, "span", "pq-outline-title", plainText(node.text) || node.id),
      h(document, "span", "pq-outline-edge", label ? `→ ${label}` : "→"),
    );
    item.append(button);
    return item;
  };

  const startNode = getStart(doc);
  const ordered = startNode
    ? [startNode, ...doc.nodes.filter((node) => node.id !== startNode.id)]
    : doc.nodes;
  for (const node of ordered) {
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    list.append(row(node));
  }

  return nav;
}
