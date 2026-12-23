import type { GraphDoc, GraphNode, NodeId } from "../../model/types";
import { incoming, nodeById, outgoing, visibleOutgoing } from "../../model/doc";
import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import { iconPaths, isIconUrl, safeImageUrl } from "../../render/icons";
import { controlButton, h, svgIcon, uniqueId } from "../dom";
import { kindLabel, nodeAriaLabel, plainText, numbered } from "../text";

export interface DetailActions {
  onClose: () => void;
  /** Present when the host can build a shareable step URL. Resolves false on failure. */
  onCopyLink?: (id: NodeId) => Promise<boolean>;
  onSelect: (id: NodeId) => void;
  onRule: (rule: string, node: GraphNode) => void;
  onStartHere: (id: NodeId) => void;
  onTrace: (id: NodeId) => void;
  onExpand: (id: NodeId) => void;
}

/**
 * The node detail card. It is a labelled complementary panel, not a modal: a
 * pointer or keyboard user can keep reading the tree while it is open.
 */
export class DetailCard {
  readonly element: HTMLElement;
  readonly headingId = uniqueId("pq-detail-title");
  private readonly document: Document;
  private readonly actions: DetailActions;
  private messages: Messages;
  private openNode: NodeId | null = null;
  private copyStatus: HTMLElement | null = null;

  constructor(document: Document, messages: Messages, actions: DetailActions) {
    this.document = document;
    this.messages = messages;
    this.actions = actions;
    this.element = h(document, "aside", "pq-detail");
    this.element.hidden = true;
    this.element.setAttribute("aria-labelledby", this.headingId);
    this.element.setAttribute("role", "complementary");
    this.element.setAttribute("aria-label", translate(messages, "panel.title"));
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  get nodeId(): NodeId | null {
    return this.openNode;
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    if (this.openNode) this.element.setAttribute("aria-label", this.t("panel.title"));
  }

  open(
    node: GraphNode,
    doc: GraphDoc,
    rule?: string,
    walkAvailable = false,
    path: NodeId[] = [],
  ): void {
    this.openNode = node.id;
    this.element.removeAttribute("hidden");
    this.element.replaceChildren();

    const header = h(this.document, "div", "pq-detail-head");
    const title = h(this.document, "h2", "pq-detail-title", numbered(node));
    title.id = this.headingId;
    const close = controlButton(this.document, this.t("panel.close"), "close", "pq-icon-button");
    close.addEventListener("click", () => this.actions.onClose());
    if (this.actions.onCopyLink) {
      const copy = controlButton(this.document, this.t("panel.link"), "link", "pq-icon-button");
      copy.addEventListener("click", () => {
        void this.actions.onCopyLink?.(node.id).then((ok) => {
          if (this.openNode !== node.id || !this.copyStatus) return;
          this.copyStatus.textContent = this.t(ok ? "panel.linkCopied" : "panel.linkFailed");
          this.copyStatus.hidden = false;
          window.setTimeout(() => {
            if (this.copyStatus) this.copyStatus.hidden = true;
          }, 2600);
        });
      });
      header.append(title, copy, close);
    } else {
      header.append(title, close);
    }
    this.element.append(header);
    if (this.actions.onCopyLink) {
      // The confirmation lives in the card, so a bottom sheet cannot hide it.
      this.copyStatus = h(this.document, "p", "pq-detail-copied");
      this.copyStatus.setAttribute("role", "status");
      this.copyStatus.hidden = true;
      this.element.append(this.copyStatus);
    } else {
      this.copyStatus = null;
    }

    const meta = h(this.document, "div", "pq-detail-meta");
    meta.append(h(this.document, "span", "pq-kind-badge", kindLabel(this.messages, node.kind)));
    if (node.group) {
      meta.append(
        h(
          this.document,
          "span",
          "pq-detail-group",
          `${this.t("panel.group")}: ${node.group}`,
        ),
      );
    }
    this.element.append(meta);

    this.appendMedia(node);
    this.element.append(
      h(
        this.document,
        "p",
        node.note?.trim() ? "pq-detail-note" : "pq-detail-note is-muted",
        node.note?.trim() ? plainText(node.note) : this.t("panel.noNote"),
      ),
    );

    const incomingCount = incoming(doc, node.id).length;
    if (incomingCount > 0) {
      this.element.append(
        h(
          this.document,
          "p",
          "pq-detail-incoming",
          this.t("panel.incoming", { count: incomingCount }),
        ),
      );
    }

    if (path.length > 1) {
      const labels = path.map((id) => nodeById(doc, id)).filter((item): item is GraphNode => !!item);
      if (labels.length > 1) {
        const nav = h(this.document, "nav", "pq-detail-path");
        nav.setAttribute(
          "aria-label",
          this.t("a11y.path", {
            start: plainText(labels[0].text) || labels[0].id,
            end: plainText(labels[labels.length - 1].text) || labels[labels.length - 1].id,
          }),
        );
        const list = h(this.document, "ol", "pq-detail-path-list");
        // A long path would cover the tree: keep the start and the last steps.
        const shown = labels.length > 4 ? [labels[0], null, ...labels.slice(-3)] : labels;
        shown.forEach((item, index) => {
          if (!item) {
            list.append(h(this.document, "li", "", "…"));
            return;
          }
          const entry = h(
            this.document,
            "span",
            "pq-detail-path-item",
            plainText(item.text) || item.id,
          );
          if (index === shown.length - 1) entry.setAttribute("aria-current", "step");
          const listItem = h(this.document, "li");
          listItem.append(entry);
          list.append(listItem);
        });
        nav.append(list);
        this.element.append(nav);
      }
    }

    const outcomes = visibleOutgoing(doc, node.id);
    if (outcomes.length) {
      const section = h(this.document, "section", "pq-detail-section");
      section.append(h(this.document, "h3", "pq-detail-subtitle", this.t("panel.outcomes")));
      const list = h(this.document, "ul", "pq-outcome-list");
      for (const edge of outcomes) {
        const target = nodeById(doc, edge.to);
        if (!target) continue;
        const item = h(this.document, "li");
        const visible = edge.label?.trim() || plainText(target.text) || target.id;
        const button = h(this.document, "button", "pq-outcome", visible);
        button.type = "button";
        button.dataset.nodeId = target.id;
        const targetLabel = nodeAriaLabel(
          this.messages,
          target,
          visibleOutgoing(doc, target.id).length,
        );
        // The visible edge label must be part of the accessible name.
        button.setAttribute(
          "aria-label",
          edge.label?.trim() ? `${visible}. ${targetLabel}` : targetLabel,
        );
        button.addEventListener("click", () => this.actions.onSelect(target.id));
        item.append(button);
        list.append(item);
      }
      section.append(list);
      this.element.append(section);
    }

    const actions = h(this.document, "div", "pq-detail-actions");
    if (node.briefMore) {
      const more = controlButton(
        this.document,
        this.t("brief.expand"),
        "plus",
        "pq-button pq-button--primary",
      );
      more.addEventListener("click", () => this.actions.onExpand(node.id));
      actions.append(more);
    }
    if (rule) {
      const ruleButton = controlButton(
        this.document,
        this.t("panel.rule"),
        "link",
        "pq-button pq-button--primary",
      );
      ruleButton.addEventListener("click", () => this.actions.onRule(rule, node));
      actions.append(ruleButton);
    }
    const trace = controlButton(this.document, this.t("panel.trace"), "tree", "pq-button");
    trace.addEventListener("click", () => this.actions.onTrace(node.id));
    actions.append(trace);
    if (walkAvailable) {
      const start = controlButton(this.document, this.t("panel.startHere"), "play", "pq-button");
      start.addEventListener("click", () => this.actions.onStartHere(node.id));
      actions.append(start);
    }
    if (actions.childElementCount) this.element.append(actions);
  }

  close(): void {
    this.openNode = null;
    this.copyStatus = null;
    this.element.hidden = true;
    this.element.replaceChildren();
  }

  private appendMedia(node: GraphNode): void {
    const media = node.media;
    if (!media || media.position === "background") return;
    const figure = h(this.document, "figure", "pq-detail-media");
    if (media.image) {
      const safe = safeImageUrl(media.image);
      if (safe) {
        const image = this.document.createElement("img");
        image.src = safe;
        image.alt = media.alt ?? "";
        image.loading = "lazy";
        figure.append(image);
      }
    } else if (media.icon && isIconUrl(media.icon)) {
      const safe = safeImageUrl(media.icon);
      if (safe) {
        const image = this.document.createElement("img");
        image.src = safe;
        image.alt = media.alt ?? "";
        image.loading = "lazy";
        figure.append(image);
      }
    } else if (media.icon) {
      const paths = iconPaths(media.icon);
      if (paths) {
        const icon = svgIcon(this.document, paths, "pq-detail-icon");
        figure.append(icon);
      }
    }
    if (media.alt) figure.append(h(this.document, "figcaption", "", media.alt));
    if (figure.childElementCount) this.element.append(figure);
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.messages, key, params);
  }
}
