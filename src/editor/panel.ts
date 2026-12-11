/**
 * The editor panel: one panel for the selected node, the selected edge, or no
 * selection. It is rebuilt only when the selection or the document shape
 * changes; every control reads its value from the document.
 */
import type {
  Diagnostic,
  Format,
  GraphDoc,
  GraphNode,
  Media,
  MediaPosition,
  NodeId,
  Port,
} from "../model/types";
import { ARROWS, EDGE_DASHES, EDGE_STYLES, MEDIA_POSITIONS, PORTS, SHAPES } from "../model/types";
import { getStart, incoming, nodeById, outgoing } from "../model/doc";
import type { Messages } from "../i18n/types";
import { formatDiagnostic, translate } from "../i18n/translate";
import { controlButton, h, uniqueId } from "../interact/dom";
import type { EdgePatch, NodePatch } from "../model/ops";

export interface EditorPanelState {
  doc: GraphDoc;
  selected: NodeId | null;
  edge: { from: NodeId; to: NodeId } | null;
  connectFrom: NodeId | null;
  format: Format;
  canUndo: boolean;
  canRedo: boolean;
  canResetLayout: boolean;
  savedAt: string | null;
  src: boolean;
  shared: boolean;
  diagnostics: Diagnostic[];
  draft: string | null;
  message: string | null;
}

export interface EditorPanelActions {
  close(): void;
  undo(): void;
  redo(): void;
  addChild(id: NodeId): void;
  connect(id: NodeId | null): void;
  removeNode(id: NodeId): void;
  setStart(id: NodeId): void;
  setFormat(format: Format): void;
  patchNode(id: NodeId, patch: NodePatch): void;
  patchEdge(from: NodeId, to: NodeId, patch: EdgePatch): void;
  retarget(from: NodeId, to: NodeId, next: NodeId): void;
  removeEdge(from: NodeId, to: NodeId): void;
  addLink(from: NodeId, to: NodeId): void;
  resetNode(id: NodeId): void;
  resetLayout(): void;
  select(id: NodeId | null): void;
  download(): void;
  copy(): void;
  share(): void;
  loadFile(): void;
  print(): void;
  svg(): void;
  png(): void;
  restoreDraft(): void;
  discardDraft(): void;
  addFirstStep(): void;
}

const SHAPE_OPTIONS = ["", ...SHAPES] as const;
const KIND_OPTIONS = ["auto", "action", "decision", "other"] as const;
const MEDIA_OPTIONS = ["", ...MEDIA_POSITIONS] as const;

function derivedKind(text: string): string {
  return text.trim().endsWith("?") ? "decision" : "action";
}

function rulebookIds(document: Document): string[] {
  const ids: string[] = [];
  for (const element of document.querySelectorAll(
    "#rulebook-content h2[id], #rulebook-content h3[id], .rulebook-shell h2[id], .rulebook-shell h3[id]",
  )) {
    const id = element.getAttribute("id");
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** The action buttons that are useful for the current selection. */
export class EditorPanel {
  readonly element: HTMLElement;
  private readonly document: Document;
  private messages: Messages;
  private state?: EditorPanelState;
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
    const focused = this.element.querySelector<HTMLElement>(":focus");
    const focusKey = focused?.dataset.field;
    const selection = this.element.scrollTop;
    this.element.replaceChildren();
    this.element.setAttribute("aria-labelledby", this.titleId);
    this.element.classList.toggle("is-connecting", !!state.connectFrom);

    const header = h(this.document, "div", "pq-editor-head");
    const title = h(this.document, "h2", "pq-editor-title", this.t("editor.title"));
    title.id = this.titleId;
    const close = controlButton(this.document, this.t("editor.done"), "close", "pq-icon-button");
    close.addEventListener("click", () => this.actions.close());
    header.append(title, close);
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
      const restore = h(this.document, "button", "pq-button pq-button--primary", this.t("editor.restoreButton"));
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

    this.element.append(this.actions_row(state));
    this.element.append(h(this.document, "p", "pq-editor-hint", this.t("editor.directHint")));

    if (state.connectFrom) {
      this.element.append(
        h(this.document, "p", "pq-editor-hint", this.t("editor.connectHint")),
      );
    }

    if (state.edge) this.appendEdge(state, state.edge);
    else if (state.selected) this.appendNode(state, state.selected);
    else this.appendEmpty(state);

    this.appendDiagnostics(state);
    this.appendHelp();

    if (state.savedAt) {
      this.element.append(
        h(this.document, "p", "pq-editor-saved", this.t("editor.saved", { time: state.savedAt })),
      );
    }
    if (focusKey) {
      this.element
        .querySelector<HTMLElement>(`[data-field="${focusKey.replace(/["\\]/g, "\\$&")}"]`)
        ?.focus();
    }
    this.element.scrollTop = selection;
  }

  private t(key: string, params?: Record<string, string | number>): string {
    return translate(this.messages, key, params);
  }

  private actions_row(state: EditorPanelState): HTMLElement {
    const row = h(this.document, "div", "pq-editor-actions");
    const add = (label: string, onClick: () => void, disabled = false, primary = false): void => {
      const button = h(
        this.document,
        "button",
        primary ? "pq-button pq-button--primary" : "pq-button",
        label,
      );
      button.type = "button";
      button.disabled = disabled;
      button.addEventListener("click", onClick);
      row.append(button);
    };
    add(this.t("editor.undo"), () => this.actions.undo(), !state.canUndo);
    add(this.t("editor.redo"), () => this.actions.redo(), !state.canRedo);
    const id = state.selected;
    if (id) {
      add(this.t("editor.addChild"), () => this.actions.addChild(id));
      add(
        state.connectFrom === id ? this.t("editor.cancelConnect") : this.t("editor.connect"),
        () => this.actions.connect(state.connectFrom === id ? null : id),
      );
    }
    if (state.canResetLayout) {
      add(this.t("editor.resetLayout"), () => this.actions.resetLayout());
    }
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
    row.append(format);

    const tools = h(this.document, "div", "pq-editor-actions pq-editor-actions--tools");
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
    const wrapper = h(this.document, "div", "pq-editor-action-block");
    wrapper.append(row, tools);
    return wrapper;
  }

  private appendEmpty(state: EditorPanelState): void {
    const empty = h(this.document, "div", "pq-editor-empty");
    empty.append(h(this.document, "p", "", this.t("editor.selectHint")));
    if (!state.doc.nodes.length) {
      const add = h(this.document, "button", "pq-button pq-button--primary", this.t("editor.firstStep"));
      add.type = "button";
      add.addEventListener("click", () => this.actions.addFirstStep());
      empty.append(add);
    }
    this.element.append(empty);
  }

  private appendNode(state: EditorPanelState, id: NodeId): void {
    const node = nodeById(state.doc, id);
    if (!node) return;
    const body = h(this.document, "div", "pq-editor-body");
    this.element.append(body);

    const kind = derivedKind(node.text);
    const kindValue =
      node.kind === kind ? "auto" : node.kind === "action" || node.kind === "decision" ? node.kind : "other";
    const kindField = this.selectControl(
      "kind",
      this.t("editor.kind"),
      KIND_OPTIONS.map((value) => [value, this.t(`editor.kind.${value}`)] as [string, string]),
      kindValue,
      (value) => {
        if (value === "auto") this.actions.patchNode(id, { kind });
        else if (value === "other") return;
        else this.actions.patchNode(id, { kind: value });
      },
    );
    body.append(kindField);
    if (kindValue === "other") {
      const custom = this.textControl("kindCustom", this.t("editor.kindCustom"), node.kind, (value) => {
        if (value.trim()) this.actions.patchNode(id, { kind: value });
      });
      body.append(custom);
    }

    body.append(
      this.textControl("text", this.t("editor.text"), node.text, (value) => {
        if (!value.trim()) return;
        const patch: NodePatch = { text: value };
        if (node.kind === derivedKind(node.text) && derivedKind(value) !== node.kind) {
          patch.kind = derivedKind(value);
        }
        this.actions.patchNode(id, patch);
      }, "textarea", 2),
    );
    body.append(
      this.textControl("note", this.t("editor.note"), node.note ?? "", (value) => {
        this.actions.patchNode(id, { note: value });
      }, "textarea", 3),
    );

    const shape = this.selectControl(
      "shape",
      this.t("editor.shape"),
      SHAPE_OPTIONS.map((value) => [value, value ? this.t(`shape.${value}`) : this.t("editor.auto")] as [string, string]),
      node.shape ?? "",
      (value) => this.actions.patchNode(id, { shape: value }),
    );
    body.append(shape);

    const rule = this.textControl("rule", this.t("editor.rule"), node.rule ?? "", (value) => {
      this.actions.patchNode(id, { rule: value });
    });
    const ids = rulebookIds(this.document);
    if (ids.length) {
      const listId = uniqueId("pq-rule-ids");
      const datalist = this.document.createElement("datalist");
      datalist.id = listId;
      for (const ruleId of ids) {
        const option = this.document.createElement("option");
        option.value = ruleId;
        datalist.append(option);
      }
      rule.append(datalist);
      const input = rule.querySelector("input");
      if (input) input.setAttribute("list", listId);
    }
    rule.append(h(this.document, "p", "pq-editor-hint", this.t("editor.ruleHint")));
    body.append(rule);

    const classes = h(this.document, "div", "pq-field");
    classes.append(h(this.document, "span", "pq-field-label", this.t("editor.class")));
    const chips = h(this.document, "div", "pq-editor-chips");
    for (const token of ["warn", "tip", "muted"]) {
      const active = (node.classes ?? []).includes(token);
      const chip = h(this.document, "button", active ? "pq-chip is-active" : "pq-chip", token);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(active));
      chip.addEventListener("click", () => {
        const current = new Set(node.classes ?? []);
        if (current.has(token)) current.delete(token);
        else current.add(token);
        this.actions.patchNode(id, { classes: [...current] });
      });
      chips.append(chip);
    }
    classes.append(chips);
    body.append(classes);

    body.append(
      this.textControl("group", this.t("editor.group"), node.group ?? "", (value) => {
        this.actions.patchNode(id, { group: value });
      }),
    );

    this.appendMedia(body, node);
    this.appendStart(body, state, node);
    this.appendOutgoing(body, state, node);
    this.appendIncoming(body, state, node);
    this.appendAddLink(body, state, node);

    const footer = h(this.document, "div", "pq-editor-footer");
    const deleteButton = h(
      this.document,
      "button",
      "pq-button pq-button--danger",
      this.t("editor.delete"),
    );
    deleteButton.type = "button";
    // The editor owns the two-click confirmation and its message.
    deleteButton.addEventListener("click", () => this.actions.removeNode(id));
    footer.append(deleteButton);
    if (node.pos || node.size) {
      const reset = h(this.document, "button", "pq-button", this.t("editor.resetPosition"));
      reset.type = "button";
      reset.addEventListener("click", () => this.actions.resetNode(id));
      footer.append(reset);
    }
    body.append(footer);
  }

  private appendMedia(body: HTMLElement, node: GraphNode): void {
    const fieldset = h(this.document, "fieldset", "pq-editor-fieldset");
    fieldset.append(h(this.document, "legend", "", this.t("editor.media")));
    const media = node.media;
    const commit = (patch: Partial<Media>): void => {
      const next: Media = {
        position: media?.position ?? "left",
        ...media,
        ...patch,
      };
      if (patch.position !== undefined) next.position = patch.position;
      if (!next.image && !next.icon) this.actions.patchNode(node.id, { media: null });
      else this.actions.patchNode(node.id, { media: next });
    };
    fieldset.append(
      this.textControl("image", this.t("editor.image"), media?.image ?? "", (value) => {
        commit({ image: value.trim() || undefined });
      }),
    );
    fieldset.append(
      this.textControl("imageAlt", this.t("editor.imageAlt"), media?.alt ?? "", (value) => {
        commit({ alt: value.trim() || undefined });
      }),
    );
    fieldset.append(
      this.textControl("icon", this.t("editor.icon"), media?.icon ?? "", (value) => {
        commit({ icon: value.trim() || undefined });
      }),
    );
    fieldset.append(
      this.selectControl(
        "media",
        this.t("editor.position"),
        MEDIA_OPTIONS.map((value) => [
          value,
          value ? this.t(`editor.media.${value}`) : this.t("editor.auto"),
        ] as [string, string]),
        media?.position ?? "",
        (value) => commit({ position: (value || "left") as MediaPosition }),
      ),
    );
    const sizes = h(this.document, "div", "pq-editor-row");
    for (const [key, label] of [
      ["width", this.t("editor.width")],
      ["height", this.t("editor.height")],
    ] as const) {
      const field = this.textControl(
        key,
        label,
        media?.[key] ? String(media[key]) : "",
        (value) => {
          const number = Number.parseInt(value, 10);
          if (key === "width") commit({ width: Number.isFinite(number) ? number : undefined });
          else commit({ height: Number.isFinite(number) ? number : undefined });
        },
        "number",
      );
      const input = field.querySelector("input");
      if (input) {
        input.min = "8";
        input.max = "800";
      }
      sizes.append(field);
    }
    fieldset.append(sizes);
    body.append(fieldset);
  }

  private appendStart(body: HTMLElement, state: EditorPanelState, node: GraphNode): void {
    const isStart = getStart(state.doc)?.id === node.id;
    const button = h(
      this.document,
      "button",
      "pq-button pq-button--small",
      isStart ? this.t("editor.isStart") : this.t("editor.setStart"),
    );
    button.type = "button";
    button.disabled = isStart;
    button.addEventListener("click", () => this.actions.setStart(node.id));
    body.append(button);
  }

  private appendOutgoing(body: HTMLElement, state: EditorPanelState, node: GraphNode): void {
    const edges = outgoing(state.doc, node.id);
    const section = h(this.document, "section", "pq-editor-section");
    section.append(h(this.document, "h3", "pq-editor-subtitle", this.t("editor.outgoing")));
    if (!edges.length) {
      section.append(h(this.document, "p", "pq-editor-hint", this.t("editor.noOutgoing")));
    }
    for (const edge of edges) {
      const target = nodeById(state.doc, edge.to);
      const row = h(this.document, "div", "pq-editor-edge");
      const head = h(this.document, "div", "pq-editor-edge-head");
      const targetSelect = this.document.createElement("select");
      targetSelect.dataset.field = "target";
      targetSelect.setAttribute("aria-label", this.t("editor.target"));
      for (const candidate of state.doc.nodes) {
        const option = this.document.createElement("option");
        option.value = candidate.id;
        option.textContent = candidate.text.slice(0, 60) || candidate.id;
        targetSelect.append(option);
      }
      targetSelect.value = edge.to;
      targetSelect.addEventListener("change", () => {
        this.actions.retarget(node.id, edge.to, targetSelect.value);
      });
      const remove = h(this.document, "button", "pq-icon-button", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", this.t("editor.deleteEdge"));
      remove.title = this.t("editor.deleteEdge");
      remove.addEventListener("click", () => this.actions.removeEdge(node.id, edge.to));
      head.append(targetSelect, remove);
      row.append(head);
      row.append(
        this.textControl(
          "label",
          this.t("editor.label"),
          edge.label ?? "",
          (value) => this.actions.patchEdge(node.id, edge.to, { label: value }),
          "input",
        ),
      );
      row.append(
        this.textControl(
          "edgeIcon",
          this.t("editor.edgeIcon"),
          edge.icon ?? "",
          (value) => this.actions.patchEdge(node.id, edge.to, { icon: value }),
          "input",
        ),
      );
      const values = h(this.document, "div", "pq-editor-row");
      values.append(
        this.selectControl(
          "edgeStyle",
          this.t("editor.edgeStyle"),
          [["", this.t("editor.default")], ...EDGE_STYLES.map((value) => [value, this.t(`edge.${value}`)] as [string, string])],
          edge.style ?? "",
          (value) =>
            this.actions.patchEdge(node.id, edge.to, {
              style: value ? (value as NonNullable<typeof edge.style>) : null,
            }),
        ),
      );
      values.append(
        this.selectControl(
          "edgeDash",
          this.t("editor.edgeDash"),
          [["", this.t("editor.default")], ...EDGE_DASHES.map((value) => [value, this.t(`editor.dash.${value}`)] as [string, string])],
          edge.dash ?? "",
          (value) =>
            this.actions.patchEdge(node.id, edge.to, {
              dash: value ? (value as NonNullable<typeof edge.dash>) : null,
            }),
        ),
      );
      row.append(values);
      const arrowValues = h(this.document, "div", "pq-editor-row");
      arrowValues.append(
        this.selectControl(
          "arrow",
          this.t("editor.arrow"),
          [["", this.t("editor.default")], ...ARROWS.map((value) => [value, this.t(`editor.arrowValue.${value}`)] as [string, string])],
          edge.arrow ?? "",
          (value) =>
            this.actions.patchEdge(node.id, edge.to, {
              arrow: value ? (value as NonNullable<typeof edge.arrow>) : null,
            }),
        ),
      );
      row.append(arrowValues);
      row.append(this.portControls(node.id, edge.to, edge.ports));
      row.append(
        h(
          this.document,
          "p",
          "pq-editor-hint",
          target ? this.t("editor.to", { text: target.text.slice(0, 60) }) : edge.to,
        ),
      );
      section.append(row);
    }
    body.append(section);
  }

  private portControls(
    from: NodeId,
    to: NodeId,
    ports: { from: Port; to: Port } | undefined,
  ): HTMLElement {
    const row = h(this.document, "div", "pq-editor-row");
    for (const key of ["from", "to"] as const) {
      const value = key === "from" ? ports?.from ?? "auto" : ports?.to ?? "auto";
      row.append(
        this.selectControl(
          key === "from" ? "fromPort" : "toPort",
          this.t(key === "from" ? "editor.fromPort" : "editor.toPort"),
          PORTS.map((port) => [port, this.t(`editor.port.${port}`)] as [string, string]),
          value,
          (next) => {
            const current = { from: ports?.from ?? "auto", to: ports?.to ?? "auto" } as {
              from: Port;
              to: Port;
            };
            current[key] = next as Port;
            this.actions.patchEdge(
              from,
              to,
              current.from === "auto" && current.to === "auto" ? { ports: null } : { ports: current },
            );
          },
        ),
      );
    }
    return row;
  }

  private appendIncoming(body: HTMLElement, state: EditorPanelState, node: GraphNode): void {
    const edges = incoming(state.doc, node.id);
    if (!edges.length) return;
    const section = h(this.document, "section", "pq-editor-section");
    section.append(h(this.document, "h3", "pq-editor-subtitle", this.t("editor.incoming")));
    const list = h(this.document, "ul", "pq-editor-incoming");
    for (const edge of edges) {
      const source = nodeById(state.doc, edge.from);
      const item = h(this.document, "li");
      const text = source?.text.slice(0, 60) || edge.from;
      const button = h(this.document, "button", "pq-editor-link", text);
      button.type = "button";
      button.addEventListener("click", () => this.actions.select(edge.from));
      item.append(button);
      if (edge.label) item.append(h(this.document, "span", "pq-editor-hint", ` [${edge.label}]`));
      list.append(item);
    }
    section.append(list);
    body.append(section);
  }

  private appendAddLink(body: HTMLElement, state: EditorPanelState, node: GraphNode): void {
    const section = h(this.document, "section", "pq-editor-section");
    section.append(h(this.document, "h3", "pq-editor-subtitle", this.t("editor.addLink")));
    const row = h(this.document, "div", "pq-editor-row");
    const select = this.document.createElement("select");
    select.dataset.field = "linkTarget";
    select.setAttribute("aria-label", this.t("editor.target"));
    const taken = new Set(outgoing(state.doc, node.id).map((edge) => edge.to));
    for (const candidate of state.doc.nodes) {
      if (candidate.id === node.id || taken.has(candidate.id)) continue;
      const option = this.document.createElement("option");
      option.value = candidate.id;
      option.textContent = candidate.text.slice(0, 60) || candidate.id;
      select.append(option);
    }
    const add = h(this.document, "button", "pq-button pq-button--small", this.t("editor.add"));
    add.type = "button";
    add.disabled = select.options.length === 0;
    add.addEventListener("click", () => {
      if (select.value) this.actions.addLink(node.id, select.value);
    });
    row.append(select, add);
    section.append(row);
    body.append(section);
  }

  private appendEdge(state: EditorPanelState, edge: { from: NodeId; to: NodeId }): void {
    const body = h(this.document, "div", "pq-editor-body");
    this.element.append(body);
    const from = nodeById(state.doc, edge.from);
    const to = nodeById(state.doc, edge.to);
    body.append(
      h(
        this.document,
        "p",
        "pq-editor-hint",
        this.t("editor.edgeBetween", {
          from: from?.text.slice(0, 40) || edge.from,
          to: to?.text.slice(0, 40) || edge.to,
        }),
      ),
    );
    const data = state.doc.edges.find(
      (candidate) => candidate.from === edge.from && candidate.to === edge.to,
    );
    if (!data) return;
    body.append(
      this.textControl("edgeLabel", this.t("editor.label"), data.label ?? "", (value) => {
        this.actions.patchEdge(edge.from, edge.to, { label: value });
      }),
      this.textControl("edgeIcon", this.t("editor.edgeIcon"), data.icon ?? "", (value) => {
        this.actions.patchEdge(edge.from, edge.to, { icon: value });
      }),
      this.selectControl(
        "edgeStyle",
        this.t("editor.edgeStyle"),
        [["", this.t("editor.default")], ...EDGE_STYLES.map((value) => [value, this.t(`edge.${value}`)] as [string, string])],
        data.style ?? "",
        (value) =>
          this.actions.patchEdge(edge.from, edge.to, {
            style: value ? (value as NonNullable<typeof data.style>) : null,
          }),
      ),
      this.selectControl(
        "edgeDash",
        this.t("editor.edgeDash"),
        [["", this.t("editor.default")], ...EDGE_DASHES.map((value) => [value, this.t(`editor.dash.${value}`)] as [string, string])],
        data.dash ?? "",
        (value) =>
          this.actions.patchEdge(edge.from, edge.to, {
            dash: value ? (value as NonNullable<typeof data.dash>) : null,
          }),
      ),
      this.selectControl(
        "arrow",
        this.t("editor.arrow"),
        [["", this.t("editor.default")], ...ARROWS.map((value) => [value, this.t(`editor.arrowValue.${value}`)] as [string, string])],
        data.arrow ?? "",
        (value) =>
          this.actions.patchEdge(edge.from, edge.to, {
            arrow: value ? (value as NonNullable<typeof data.arrow>) : null,
          }),
      ),
      this.portControls(edge.from, edge.to, data.ports),
    );
    const footer = h(this.document, "div", "pq-editor-footer");
    const remove = h(this.document, "button", "pq-button pq-button--danger", this.t("editor.deleteEdge"));
    remove.type = "button";
    remove.addEventListener("click", () => this.actions.removeEdge(edge.from, edge.to));
    footer.append(remove);
    body.append(footer);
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
    const details = h(this.document, "details", "pq-editor-help");
    details.append(h(this.document, "summary", "", this.t("editor.help")));
    const pre = h(this.document, "pre", "pq-editor-example");
    pre.textContent = [
      "---",
      "title: My tree",
      "---",
      "",
      "Start @start",
      "  Roll a die? @roll",
      "    [yes] Take the card --> @end",
      "    [no] Skip {note: \"Optional.\"}",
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
      h(this.document, "p", "", this.t("editor.helpOutline")),
      pre,
      h(this.document, "p", "", this.t("editor.helpHeadings")),
      preHeading,
    );
    this.element.append(details);
  }

  private textControl(
    key: string,
    labelText: string,
    value: string,
    commit: (value: string) => void,
    kind: "input" | "textarea" | "number" = "input",
    rows = 2,
  ): HTMLElement {
    const field = h(this.document, "div", "pq-field");
    const label = h(this.document, "label", "", labelText);
    const id = uniqueId(`pq-editor-${key}`);
    label.htmlFor = id;
    const control =
      kind === "textarea"
        ? h(this.document, "textarea")
        : h(this.document, "input");
    control.id = id;
    control.dataset.field = key;
    if (kind === "number") {
      (control as HTMLInputElement).type = "number";
      (control as HTMLInputElement).min = "8";
      (control as HTMLInputElement).max = "800";
    }
    if (kind === "textarea") (control as HTMLTextAreaElement).rows = rows;
    control.value = value;
    control.addEventListener("change", () => commit(control.value));
    control.addEventListener("blur", () => commit(control.value));
    control.addEventListener("keydown", (event: Event) => {
      const keyboard = event as KeyboardEvent;
      if (kind === "number" || kind === "input") {
        if (keyboard.key === "Enter") {
          keyboard.preventDefault();
          control.blur();
        }
      } else if (keyboard.key === "Enter" && !keyboard.shiftKey) {
        keyboard.preventDefault();
        control.blur();
      }
    });
    field.append(label, control);
    return field;
  }

  private selectControl(
    key: string,
    labelText: string,
    options: [string, string][],
    value: string,
    commit: (value: string) => void,
  ): HTMLElement {
    const field = h(this.document, "div", "pq-field");
    const label = h(this.document, "label", "", labelText);
    const id = uniqueId(`pq-editor-${key}`);
    label.htmlFor = id;
    const select = this.document.createElement("select");
    select.id = id;
    select.dataset.field = key;
    for (const [optionValue, text] of options) {
      const option = this.document.createElement("option");
      option.value = optionValue;
      option.textContent = text;
      select.append(option);
    }
    select.value = value;
    select.addEventListener("change", () => commit(select.value));
    field.append(label, select);
    return field;
  }
}
