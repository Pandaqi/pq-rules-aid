import type { GraphDoc, GraphEdge, GraphNode, NodeId } from "../../model/types";
import { nodeById, visibleOutgoing } from "../../model/doc";
import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import { iconPaths, isIconUrl, safeImageUrl } from "../../render/icons";
import { controlButton, h } from "../dom";
import { choiceLabel, kindLabel, plainText, numbered } from "../text";

interface WalkActions {
  onChoose: (edgeId: string) => void;
  onBack: () => void;
  onRestart: () => void;
  onExit: () => void;
  onShowFull: () => void;
}

/** The bottom walk bar: current text, choices, and history controls. */
export class WalkBar {
  readonly element: HTMLElement;
  private readonly document: Document;
  private messages: Messages;
  private readonly actions: WalkActions;

  constructor(document: Document, messages: Messages, actions: WalkActions) {
    this.document = document;
    this.messages = messages;
    this.actions = actions;
    this.element = h(document, "section", "pq-walk");
    this.element.hidden = true;
    this.element.setAttribute("aria-label", this.t("walk.label"));
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    this.element.setAttribute("aria-label", this.t("walk.label"));
  }

  hide(): void {
    this.element.hidden = true;
    this.element.replaceChildren();
  }

  show(node: GraphNode, doc: GraphDoc, historyLength: number): void {
    this.element.hidden = false;
    this.element.replaceChildren();
    const current = h(this.document, "div", "pq-walk-current");
    current.append(
      h(this.document, "span", "pq-walk-kicker", this.t("walk.current")),
      h(this.document, "h2", "pq-walk-title", numbered(node)),
      h(this.document, "span", "pq-kind-badge", kindLabel(this.messages, node.kind)),
    );
    this.appendMedia(current, node);
    if (node.note?.trim()) {
      current.append(h(this.document, "p", "pq-walk-note", plainText(node.note)));
    }
    this.element.append(current);

    const edges = visibleOutgoing(doc, node.id).filter((edge) => nodeById(doc, edge.to));
    const choices = h(this.document, "div", "pq-walk-choices");
    if (!edges.length && !node.briefMore) {
      choices.append(h(this.document, "p", "pq-walk-end", this.t("walk.end")));
    } else {
      for (const edge of edges) {
        const target = nodeById(doc, edge.to);
        if (!target) continue;
        const button = h(
          this.document,
          "button",
          "pq-walk-choice",
          choiceLabel(this.messages, edge, target, edges.length),
        );
        button.type = "button";
        button.dataset.edgeId = edge.id;
        button.setAttribute("aria-label", choiceLabel(this.messages, edge, target, edges.length));
        button.addEventListener("click", () => this.actions.onChoose(edge.id));
        choices.append(button);
      }
    }
    // The short view cuts the tree here: offer the rest without leaving the walk.
    if (node.briefMore) {
      const more = h(this.document, "button", "pq-walk-choice pq-walk-more", this.t("brief.showFull"));
      more.type = "button";
      more.addEventListener("click", () => this.actions.onShowFull());
      choices.append(more);
    }
    this.element.append(choices);

    const nav = h(this.document, "div", "pq-walk-nav");
    const back = controlButton(this.document, this.t("walk.back"), "back", "pq-button");
    back.disabled = historyLength === 0;
    back.addEventListener("click", () => this.actions.onBack());
    const restart = controlButton(
      this.document,
      this.t("walk.restart"),
      "restart",
      "pq-button",
    );
    restart.addEventListener("click", () => this.actions.onRestart());
    const exit = controlButton(this.document, this.t("walk.exit"), "close", "pq-button");
    exit.addEventListener("click", () => this.actions.onExit());
    nav.append(back, restart, exit);
    this.element.append(nav);
  }

  private appendMedia(parent: HTMLElement, node: GraphNode): void {
    const media = node.media;
    if (!media || media.position === "background") return;
    const row = h(this.document, "div", "pq-walk-media");
    if (media.image) {
      const safe = safeImageUrl(media.image);
      if (safe) {
        const image = this.document.createElement("img");
        image.src = safe;
        image.alt = media.alt ?? "";
        image.loading = "lazy";
        row.append(image);
      }
    } else if (media.icon && isIconUrl(media.icon)) {
      const safe = safeImageUrl(media.icon);
      if (safe) {
        const image = this.document.createElement("img");
        image.src = safe;
        image.alt = media.alt ?? "";
        image.loading = "lazy";
        row.append(image);
      }
    } else if (media.icon) {
      const paths = iconPaths(media.icon);
      if (paths) {
        const svg = this.document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        for (const data of paths) {
          const path = this.document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d", data);
          svg.append(path);
        }
        row.append(svg);
      }
    }
    if (media.alt) row.append(h(this.document, "span", "", media.alt));
    if (row.childElementCount) parent.append(row);
  }

  private t(key: string): string {
    return translate(this.messages, key);
  }
}

export type WalkEdge = GraphEdge;
export type WalkNode = NodeId;
