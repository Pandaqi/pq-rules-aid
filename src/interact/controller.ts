import type { Diagnostic, Direction, GraphDoc, NodeId } from "../model/types";
import { emptyDoc } from "../model/types";
import type { Messages } from "../i18n/types";
import { getMessages } from "../i18n/messages/en";
import { VERSION } from "../version";

/** The part of a preset the core needs. Other presets provide the same shape. */
export interface DiagramPresetLike {
  id: string;
  name: string;
  defaults: { theme: string; direction: Direction };
  features: { walk: boolean; editor: boolean };
}

export interface DiagramOptions {
  doc?: GraphDoc;
  theme?: string;
  locale?: string;
  messages?: Messages;
  preset?: DiagramPresetLike;
  /** Accessible name for the host. */
  title?: string;
}

export interface DiagramChange {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
}

/**
 * Owns one host element, its theme, its messages and its document.
 *
 * Milestone M1 gives the core a working model and parser seam. Layout and
 * SVG drawing are added by M2 and M3 behind this same class.
 */
export class Diagram {
  static readonly version = VERSION;
  readonly version = VERSION;
  readonly element: HTMLElement;
  readonly messages: Messages;
  readonly preset?: DiagramPresetLike;

  private _doc: GraphDoc;
  private _diagnostics: Diagnostic[] = [];
  private destroyed = false;

  constructor(element: HTMLElement, options: DiagramOptions = {}) {
    if (!element) throw new Error("@pandaqi/pq-gametrees: Diagram needs a host element.");
    this.element = element;
    this.preset = options.preset;
    this.messages = options.messages ?? getMessages(options.locale);
    this._doc = options.doc ?? emptyDoc();

    element.classList.add("pq-tree");
    element.setAttribute("data-theme", options.theme ?? this.preset?.defaults.theme ?? "neutral");
    element.setAttribute("lang", this.messages.locale);
    element.setAttribute("dir", this.messages.dir);
    if (options.title) element.setAttribute("aria-label", options.title);
    this.applyDoc();
  }

  get doc(): GraphDoc {
    return this._doc;
  }

  get diagnostics(): Diagnostic[] {
    return [...this._diagnostics];
  }

  get errors(): Diagnostic[] {
    return this._diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  }

  get warnings(): Diagnostic[] {
    return this._diagnostics.filter((diagnostic) => diagnostic.severity === "warning");
  }

  get startId(): NodeId | undefined {
    return this._doc.meta.start;
  }

  setDoc(doc: GraphDoc, diagnostics: Diagnostic[] = []): void {
    this._doc = doc;
    this._diagnostics = [...diagnostics];
    this.applyDoc();
    const EventConstructor =
      this.element.ownerDocument?.defaultView?.CustomEvent ?? CustomEvent;
    this.element.dispatchEvent(
      new EventConstructor("pq:doc", { detail: { doc, diagnostics: this.diagnostics } }),
    );
  }

  setTheme(theme: string): void {
    this.element.setAttribute("data-theme", theme);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this._doc = emptyDoc();
    this._diagnostics = [];
  }

  private applyDoc(): void {
    const direction = this._doc.meta.direction;
    if (direction) this.element.setAttribute("data-direction", direction);
    else this.element.removeAttribute("data-direction");
    if (this._doc.meta.start) this.element.setAttribute("data-start", this._doc.meta.start);
    else this.element.removeAttribute("data-start");
  }
}
