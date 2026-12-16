import type { GraphDoc, NodeId } from "../../model/types";
import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import { controlButton, h, uniqueId } from "../dom";
import { kindLabel, plainText } from "../text";

export interface SearchResult {
  id: NodeId;
  text: string;
  kind: string;
}

export interface SearchActions {
  onPick: (id: NodeId) => void;
  onClose: () => void;
}

/** Plain node text and ID matching, in document order. */
export function findNodes(doc: GraphDoc, query: string, limit = 8): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const results: SearchResult[] = [];
  for (const node of doc.nodes) {
    const text = plainText(node.text);
    if (!text.toLowerCase().includes(needle) && !node.id.toLowerCase().includes(needle)) {
      continue;
    }
    results.push({ id: node.id, text: text || node.id, kind: node.kind });
    if (results.length >= limit) break;
  }
  return results;
}

/** A small search box on the canvas. It finds steps and jumps to one. */
export class SearchPanel {
  readonly element: HTMLElement;
  private readonly document: Document;
  private readonly actions: SearchActions;
  private readonly titleId = uniqueId("pq-search-title");
  private readonly inputId = uniqueId("pq-search-input");
  private readonly input: HTMLInputElement;
  private readonly label: HTMLLabelElement;
  private readonly closeButton: HTMLButtonElement;
  private readonly status: HTMLParagraphElement;
  private readonly list: HTMLUListElement;
  private messages: Messages;
  private doc: GraphDoc;
  private results: SearchResult[] = [];

  constructor(
    document: Document,
    messages: Messages,
    doc: GraphDoc,
    actions: SearchActions,
  ) {
    this.document = document;
    this.messages = messages;
    this.doc = doc;
    this.actions = actions;
    this.element = h(document, "aside", "pq-search");
    this.element.hidden = true;
    this.element.setAttribute("role", "region");
    this.element.setAttribute("aria-labelledby", this.titleId);

    const title = h(document, "h2", "pq-search-title", this.t("search.label"));
    title.id = this.titleId;

    const form = h(document, "form", "pq-search-form");
    form.setAttribute("role", "search");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.pick(this.results[0]?.id);
    });

    this.label = h(document, "label", "pq-search-label", this.t("search.label"));
    this.label.htmlFor = this.inputId;

    this.input = h(document, "input", "pq-search-input");
    this.input.id = this.inputId;
    this.input.type = "search";
    this.input.autocomplete = "off";
    this.input.placeholder = this.t("search.placeholder");
    this.input.setAttribute("aria-controls", `${this.inputId}-results`);
    this.input.addEventListener("input", () => this.update());
    this.input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" && this.results.length) {
        event.preventDefault();
        this.resultButtons()[0]?.focus();
      }
    });

    this.closeButton = controlButton(
      document,
      this.t("search.close"),
      "close",
      "pq-icon-button",
    );
    this.closeButton.addEventListener("click", () => this.actions.onClose());

    const row = h(document, "div", "pq-search-row");
    row.append(this.input, this.closeButton);

    this.status = h(document, "p", "pq-search-status");
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");

    this.list = h(document, "ul", "pq-search-results");
    this.list.id = `${this.inputId}-results`;

    form.append(this.label, row, this.status, this.list);
    this.element.append(title, form);
    this.element.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      this.actions.onClose();
    });
    this.update();
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  open(): void {
    this.element.hidden = false;
    this.input.focus();
    this.input.select();
  }

  close(): void {
    this.element.hidden = true;
    this.input.value = "";
    this.update();
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    this.element.querySelector(".pq-search-title")!.textContent = this.t("search.label");
    this.label.textContent = this.t("search.label");
    this.input.placeholder = this.t("search.placeholder");
    this.closeButton.setAttribute("aria-label", this.t("search.close"));
    this.closeButton.title = this.t("search.close");
    this.update();
  }

  setDoc(doc: GraphDoc): void {
    this.doc = doc;
    this.update();
  }

  private t(key: string): string {
    return translate(this.messages, key);
  }

  private update(): void {
    this.results = findNodes(this.doc, this.input.value);
    this.list.replaceChildren(
      ...this.results.map((result) => {
        const item = h(this.document, "li", "pq-search-item");
        const button = h(this.document, "button", "pq-search-result");
        button.type = "button";
        button.dataset.nodeId = result.id;
        button.setAttribute(
          "aria-label",
          translate(this.messages, "search.goTo", { text: result.text }),
        );
        button.append(
          h(this.document, "span", "pq-search-result-text", result.text),
          h(
            this.document,
            "span",
            "pq-search-result-kind",
            kindLabel(this.messages, result.kind),
          ),
        );
        button.addEventListener("click", () => this.pick(result.id));
        item.append(button);
        return item;
      }),
    );
    const query = this.input.value.trim();
    if (!query) {
      this.status.textContent = this.t("search.hint");
    } else if (!this.results.length) {
      this.status.textContent = this.t("search.none");
    } else if (this.results.length === 1) {
      this.status.textContent = this.t("search.one");
    } else {
      this.status.textContent = translate(this.messages, "search.many", {
        count: this.results.length,
      });
    }
  }

  private pick(id: NodeId | undefined): void {
    if (!id) return;
    this.actions.onPick(id);
  }

  private resultButtons(): HTMLButtonElement[] {
    return [...this.list.querySelectorAll<HTMLButtonElement>(".pq-search-result")];
  }
}
