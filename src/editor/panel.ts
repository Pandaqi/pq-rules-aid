/**
 * The editor panel: one panel for the selected node, the selected edge, or no
 * selection. It is rebuilt only when the selection or the document shape
 * changes; every control reads its value from the document.
 */
import type { Messages } from "../i18n/types";
import { formatDiagnostic, translate } from "../i18n/translate";
import { controlButton, h, uniqueId } from "../interact/dom";
import { appendNode } from "./panel/node";
import { appendEdge } from "./panel/sections";
import { panelGroup, type PanelContext } from "./panel/fields";
import type { EditorPanelActions, EditorPanelState } from "./panel/types";

export type { EditorPanelActions, EditorPanelState } from "./panel/types";

/** The action buttons that are useful for the current selection. */
export class EditorPanel {
  readonly element: HTMLElement;
  private readonly document: Document;
  private messages: Messages;
  private state?: EditorPanelState;
  /** Folding parts the reader opened. A rebuild keeps them open. */
  private readonly opened = new Set<string>();
  private pressed = false;
  private pending?: EditorPanelState;
  private readonly actions: EditorPanelActions;
  private readonly titleId = uniqueId("pq-editor-title");

  constructor(document: Document, messages: Messages, actions: EditorPanelActions) {
    this.document = document;
    this.messages = messages;
    this.actions = actions;
    this.element = h(document, "aside", "pq-editor");
    this.element.hidden = true;
    this.element.setAttribute("role", "region");
    this.element.setAttribute("aria-labelledby", this.titleId);
    this.element.addEventListener("pointerdown", () => this.holdRender());
    // Tab saves the field it leaves. Rebuild after the focus has moved.
    this.element.addEventListener("keydown", (event) => {
      // Keys stay in the panel, apart from undo and redo on a button.
      const history = (event.ctrlKey || event.metaKey) && /^[zy]$/i.test(event.key);
      if (!history) event.stopPropagation();
      if (event.key !== "Tab") return;
      this.pressed = true;
      this.document.defaultView?.setTimeout(() => {
        this.pressed = false;
        if (this.pending) this.render(this.pending);
      }, 0);
    });
  }

  // Pressing a control blurs the text box on the canvas, which saves and asks
  // for a rebuild. Rebuilding right then would swallow the click, so wait.
  private holdRender(): void {
    this.pressed = true;
    const view = this.document.defaultView;
    const release = (): void => {
      view?.removeEventListener("pointerup", release);
      view?.removeEventListener("pointercancel", release);
      this.pressed = false;
      view?.setTimeout(() => {
        if (this.pending) this.render(this.pending);
      }, 0);
    };
    view?.addEventListener("pointerup", release);
    view?.addEventListener("pointercancel", release);
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  open(): void {
    this.element.hidden = false;
  }

  close(): void {
    this.element.hidden = true;
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    if (this.state) this.render(this.state);
  }

  render(state: EditorPanelState): void {
    this.state = state;
    this.pending = this.pressed ? state : undefined;
    if (this.pending) return;
    const focused = this.element.querySelector<HTMLElement>(":focus");
    const focusKey = focused?.dataset.field;
    const fieldsNamed = (key: string): HTMLElement[] => [
      ...this.element.querySelectorAll<HTMLElement>(
        `[data-field="${key.replace(/["\\]/g, "\\$&")}"]`,
      ),
    ];
    const focusIndex = focused && focusKey ? fieldsNamed(focusKey).indexOf(focused) : 0;
    const selection = this.element.scrollTop;
    this.element.replaceChildren();
    this.element.setAttribute("aria-labelledby", this.titleId);
    this.element.classList.toggle("is-connecting", !!state.connectFrom);

    const header = h(this.document, "div", "pq-editor-head");
    const title = h(this.document, "h2", "pq-editor-title", this.t("editor.title"));
    title.id = this.titleId;
    const close = controlButton(this.document, this.t("editor.done"), "close", "pq-icon-button");
    close.addEventListener("click", () => this.actions.close());
    const history = (label: string, run: () => void, enabled: boolean): HTMLElement => {
      const button = h(this.document, "button", "pq-button pq-button--small", label);
      button.type = "button";
      button.disabled = !enabled;
      button.dataset.field = label;
      button.addEventListener("click", run);
      return button;
    };
    header.append(
      title,
      history(this.t("editor.undo"), () => this.actions.undo(), state.canUndo),
      history(this.t("editor.redo"), () => this.actions.redo(), state.canRedo),
      close,
    );
    this.element.append(header);

    if (state.src) {
      this.element.append(h(this.document, "p", "pq-editor-note", this.t("editor.srcNote")));
    }
    if (state.shared) {
      this.element.append(h(this.document, "p", "pq-editor-note", this.t("editor.sharedNote")));
    }
    if (state.draft !== null) {
      const bar = h(this.document, "div", "pq-editor-restore");
      bar.append(h(this.document, "p", "", this.t("editor.restore")));
      const restore = h(
        this.document,
        "button",
        "pq-button pq-button--primary",
        this.t("editor.restoreButton"),
      );
      restore.type = "button";
      restore.addEventListener("click", () => this.actions.restoreDraft());
      const discard = h(this.document, "button", "pq-button", this.t("editor.discard"));
      discard.type = "button";
      discard.addEventListener("click", () => this.actions.discardDraft());
      bar.append(restore, discard);
      this.element.append(bar);
    }
    if (state.message) {
      this.element.append(h(this.document, "p", "pq-editor-message", state.message));
    }

    if (state.connectFrom) {
      this.element.append(
        h(this.document, "p", "pq-editor-hint", this.t("editor.connectHint")),
      );
    }

    const context: PanelContext = {
      document: this.document,
      actions: this.actions,
      t: (key, params) => this.t(key, params),
    };
    if (state.edge) appendEdge(context, this.element, state, state.edge);
    else if (state.selected) appendNode(context, this.element, state, state.selected);
    else this.appendEmpty(state);

    this.appendFiles(state);
    this.appendDiagnostics(state);
    this.appendHelp();

    if (state.savedAt) {
      this.element.append(
        h(this.document, "p", "pq-editor-saved", this.t("editor.saved", { time: state.savedAt })),
      );
    }
    for (const group of this.element.querySelectorAll<HTMLDetailsElement>("[data-section]")) {
      const key = group.dataset.section ?? "";
      group.open = this.opened.has(key);
      // Remember on click: "toggle" fires too late to survive a rebuild.
      group.querySelector("summary")?.addEventListener("click", () => {
        if (group.open) this.opened.delete(key);
        else this.opened.add(key);
      });
    }
    if (focusKey) fieldsNamed(focusKey)[focusIndex]?.focus();
    this.element.scrollTop = selection;
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.messages, key, params);
  }

  /** Saving and exporting are occasional, so they stay folded until asked for. */
  private appendFiles(state: EditorPanelState): void {
    const format = h(this.document, "select", "pq-editor-format");
    format.dataset.field = "format";
    format.setAttribute("aria-label", this.t("editor.format"));
    for (const value of ["outline", "headings"] as const) {
      const option = h(this.document, "option", "", this.t(`editor.format.${value}`));
      option.value = value;
      format.append(option);
    }
    format.value = state.format;
    format.addEventListener("change", () => {
      this.actions.setFormat(format.value === "headings" ? "headings" : "outline");
    });
    const tools = h(this.document, "div", "pq-editor-actions");
    const tool = (label: string, onClick: () => void): void => {
      const button = h(this.document, "button", "pq-button pq-button--small", label);
      button.type = "button";
      button.addEventListener("click", onClick);
      tools.append(button);
    };
    tool(this.t("editor.download"), () => this.actions.download());
    tool(this.t("editor.copy"), () => this.actions.copy());
    tool(this.t("editor.share"), () => this.actions.share());
    tool(this.t("editor.load"), () => this.actions.loadFile());
    tool(this.t("editor.print"), () => this.actions.print());
    tool(this.t("editor.svg"), () => this.actions.svg());
    tool(this.t("editor.png"), () => this.actions.png());
    if (state.canResetLayout) {
      tool(this.t("editor.resetLayout"), () => this.actions.resetLayout());
    }
    const formatRow = h(this.document, "label", "pq-editor-field", this.t("editor.format"));
    formatRow.append(format);
    const files = panelGroup(this.document, "files", this.t("editor.files"));
    files.append(tools, formatRow);
    this.element.append(files);
  }

  private appendEmpty(state: EditorPanelState): void {
    const empty = h(this.document, "div", "pq-editor-empty");
    empty.append(h(this.document, "p", "", this.t("editor.selectHint")));
    if (!state.doc.nodes.length) {
      const add = h(
        this.document,
        "button",
        "pq-button pq-button--primary",
        this.t("editor.firstStep"),
      );
      add.type = "button";
      add.addEventListener("click", () => this.actions.addFirstStep());
      empty.append(add);
    }
    this.element.append(empty);
  }

  private appendDiagnostics(state: EditorPanelState): void {
    if (!state.diagnostics.length) return;
    const section = h(this.document, "section", "pq-editor-section pq-editor-diagnostics");
    section.append(h(this.document, "h3", "pq-editor-subtitle", this.t("editor.problems")));
    const list = h(this.document, "ul", "pq-diagnostics-list");
    for (const diagnostic of state.diagnostics.slice(0, 20)) {
      const item = h(this.document, "li");
      const button = h(
        this.document,
        "button",
        diagnostic.severity === "error" ? "pq-editor-diagnostic is-error" : "pq-editor-diagnostic",
        `${diagnostic.line}:${diagnostic.column} ${formatDiagnostic(diagnostic, this.messages)}`,
      );
      button.type = "button";
      button.addEventListener("click", () => {
        if (diagnostic.nodeId) this.actions.select(diagnostic.nodeId);
      });
      item.append(button);
      list.append(item);
    }
    if (state.diagnostics.length > 20) {
      list.append(
        h(
          this.document,
          "li",
          "pq-editor-hint",
          this.t("editor.more", { count: state.diagnostics.length - 20 }),
        ),
      );
    }
    section.append(list);
    this.element.append(section);
  }

  private appendHelp(): void {
    const details = panelGroup(this.document, "help", this.t("editor.help"));
    details.classList.add("pq-editor-help");
    const pre = h(this.document, "pre", "pq-editor-example");
    pre.textContent = [
      "---",
      "title: My tree",
      "---",
      "",
      "Start @start",
      "  Roll a die? @roll",
      "    [yes] Take the card --> @end",
      '    [no] Skip {note: "Optional."}',
      "  End @end",
    ].join("\n");
    const preHeading = h(this.document, "pre", "pq-editor-example");
    preHeading.textContent = [
      "---",
      "format: headings",
      "---",
      "",
      "# start: Start",
      "## roll: Roll a die?",
      "### [yes] Take the card --> @end",
      "[label] --> @target",
    ].join("\n");
    details.append(
      h(this.document, "p", "", this.t("editor.directHint")),
      h(this.document, "p", "", this.t("editor.helpOutline")),
      pre,
      h(this.document, "p", "", this.t("editor.helpHeadings")),
      preHeading,
    );
    this.element.append(details);
  }
}
