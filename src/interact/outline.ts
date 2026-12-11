import type { GraphDoc, GraphNode, NodeId } from "../model/types";
import { childrenOf, getStart, roots } from "../model/doc";
import type { Messages } from "../i18n/types";
import { translate } from "../i18n/translate";
import { h } from "./dom";
import { kindLabel, plainText } from "./text";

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

  const nodeById = new Map(doc.nodes.map((node) => [node.id, node]));
  const edgeByTarget = new Map<string, { label?: string; from: NodeId }>();
  for (const edge of doc.edges) {
    if (!edgeByTarget.has(`${edge.from}\u0000${edge.to}`)) {
      edgeByTarget.set(`${edge.from}\u0000${edge.to}`, { label: edge.label, from: edge.from });
    }
  }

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

    const children = childrenOf(doc, node.id);
    const otherEdges = doc.edges.filter(
      (edge) => edge.from === node.id && !children.some((child) => child.id === edge.to),
    );
    if (children.length || otherEdges.length) {
      const nested = h(document, "ul", "pq-outline-children");
      for (const child of children) {
        if (visited.has(child.id)) {
          nested.append(linkItem(child, edgeLabelFor(node.id, child.id)));
          continue;
        }
        visited.add(child.id);
        nested.append(row(child, edgeLabelFor(node.id, child.id)));
      }
      for (const edge of otherEdges) {
        const target = nodeById.get(edge.to);
        if (!target || target.id === node.id) continue;
        nested.append(linkItem(target, edge.label));
      }
      item.append(nested);
    }
    return item;
  };

  const edgeLabelFor = (from: NodeId, to: NodeId): string | undefined => {
    return edgeByTarget.get(`${from}\u0000${to}`)?.label;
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

  const rootNodes = roots(doc);
  const ordered = [...rootNodes, ...doc.nodes.filter((node) => !rootNodes.includes(node))];
  for (const node of ordered) {
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    list.append(row(node));
  }

  return nav;
}
