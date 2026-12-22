/** The "More" popover of the toolbar: a plain disclosure with labelled rows. */
import { controlButton, h, setControlLabel, uniqueId } from "../dom";

export class ToolbarMenu {
  readonly toggle: HTMLButtonElement;
  readonly list: HTMLDivElement;
  private readonly document: Document;

  constructor(document: Document, label: string) {
    this.document = document;
    this.list = h(document, "div", "pq-menu");
    this.list.id = uniqueId("pq-menu");
    this.list.hidden = true;
    this.toggle = controlButton(document, label, "more", "pq-button pq-button--more");
    this.toggle.dataset.action = "more";
    this.toggle.setAttribute("aria-expanded", "false");
    this.toggle.setAttribute("aria-controls", this.list.id);
    this.toggle.addEventListener("click", () => (this.isOpen ? this.close() : this.open()));
    // Choosing a row finishes the job, so the popover gets out of the way.
    this.list.addEventListener("click", (event) => {
      if ((event.target as Element).closest("button")) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.list.hidden;
  }

  setLabel(label: string): void {
    setControlLabel(this.toggle, label);
  }

  open(): void {
    this.list.hidden = false;
    this.toggle.setAttribute("aria-expanded", "true");
    this.document.addEventListener("pointerdown", this.onOutside, true);
  }

  close(): void {
    this.list.hidden = true;
    this.toggle.setAttribute("aria-expanded", "false");
    this.document.removeEventListener("pointerdown", this.onOutside, true);
  }

  private readonly onOutside = (event: Event): void => {
    const target = event.target as Node;
    if (!this.list.contains(target) && !this.toggle.contains(target)) this.close();
  };
}
