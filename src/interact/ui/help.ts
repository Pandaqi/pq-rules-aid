import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import { controlButton, h, uniqueId } from "../dom";

export interface HelpActions {
  onClose: () => void;
}

const SHORTCUTS: [string, string][] = [
  ["/", "help.searchKey"],
  ["?", "help.helpKey"],
  ["↑ ↓ ← →", "help.moveKey"],
  ["Enter", "help.openKey"],
  ["R", "help.rotateKey"],
  ["+ / −", "help.zoomKey"],
  ["0", "help.fitKey"],
  ["Esc", "help.closeKey"],
];

/** A small, focus-contained list of the keyboard shortcuts. */
export class ShortcutSheet {
  readonly element: HTMLElement;
  private readonly document: Document;
  private readonly actions: HelpActions;
  private readonly titleId = uniqueId("pq-help-title");
  private readonly closeButton: HTMLButtonElement;
  private readonly list: HTMLDListElement;
  private messages: Messages;

  constructor(document: Document, messages: Messages, actions: HelpActions) {
    this.document = document;
    this.messages = messages;
    this.actions = actions;
    this.element = h(document, "div", "pq-help");
    this.element.hidden = true;
    this.element.setAttribute("role", "dialog");
    this.element.setAttribute("aria-modal", "true");
    this.element.setAttribute("aria-labelledby", this.titleId);

    const card = h(document, "div", "pq-help-card");
    const head = h(document, "div", "pq-help-head");
    const title = h(document, "h2", "pq-help-title", this.t("help.title"));
    title.id = this.titleId;
    this.closeButton = controlButton(
      document,
      this.t("help.close"),
      "close",
      "pq-icon-button",
    );
    this.closeButton.addEventListener("click", () => this.actions.onClose());
    head.append(title, this.closeButton);

    this.list = h(document, "dl", "pq-help-list");
    card.append(head, this.list);
    this.element.append(card);
    this.element.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.actions.onClose();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        this.closeButton.focus();
      }
    });
    this.render();
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  open(): void {
    this.element.hidden = false;
    this.closeButton.focus();
  }

  close(): void {
    this.element.hidden = true;
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    this.element.querySelector(".pq-help-title")!.textContent = this.t("help.title");
    this.closeButton.setAttribute("aria-label", this.t("help.close"));
    this.closeButton.title = this.t("help.close");
    this.render();
  }

  private t(key: string): string {
    return translate(this.messages, key);
  }

  private render(): void {
    this.list.replaceChildren(
      ...SHORTCUTS.map(([keys, key]) => {
        const row = h(this.document, "div", "pq-help-row");
        const term = h(this.document, "dt", "pq-help-keys");
        for (const part of keys.split(" ")) {
          term.append(h(this.document, "kbd", "", part));
        }
        row.append(term, h(this.document, "dd", "pq-help-label", this.t(key)));
        return row;
      }),
    );
  }
}
