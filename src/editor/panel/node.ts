import type { NodeId } from "../../model/types";
import type { NodePatch } from "../../model/ops";
import { nodeById } from "../../model/doc";
import { h, uniqueId } from "../../interact/dom";
import {
  KIND_OPTIONS,
  SHAPE_OPTIONS,
  derivedKind,
  rulebookIds,
  selectControl,
  panelGroup,
  textControl,
  type PanelContext,
} from "./fields";
import type { EditorPanelState } from "./types";
import {
  appendAddLink,
  appendIncoming,
  appendMedia,
  appendOutgoing,
  appendStart,
} from "./sections";

export function appendNode(
  ctx: PanelContext,
  host: HTMLElement,
  state: EditorPanelState,
  id: NodeId,
): void {
  const node = nodeById(state.doc, id);
  if (!node) return;
  const document = ctx.document;
  const body = h(document, "div", "pq-editor-body");
  host.append(body);
  const look = panelGroup(document, "look", ctx.t("editor.look"));
  const links = panelGroup(document, "links", ctx.t("editor.links"));

  const kind = derivedKind(node.text);
  const kindValue =
    node.kind === kind
      ? "auto"
      : node.kind === "action" || node.kind === "decision"
        ? node.kind
        : "other";
  const kindField = selectControl(
    document,
    "kind",
    ctx.t("editor.kind"),
    KIND_OPTIONS.map((value) => [value, ctx.t(`editor.kind.${value}`)] as [string, string]),
    kindValue,
    (value) => {
      if (value === "auto") ctx.actions.patchNode(id, { kind });
      else if (value === "other") return;
      else ctx.actions.patchNode(id, { kind: value });
    },
  );
  look.append(kindField);
  if (kindValue === "other") {
    const custom = textControl(
      document,
      "kindCustom",
      ctx.t("editor.kindCustom"),
      node.kind,
      (value) => {
        if (value.trim()) ctx.actions.patchNode(id, { kind: value });
      },
    );
    look.append(custom);
  }

  body.append(
    textControl(
      document,
      "text",
      ctx.t("editor.text"),
      node.text,
      (value) => {
        if (!value.trim()) return;
        const patch: NodePatch = { text: value };
        if (node.kind === derivedKind(node.text) && derivedKind(value) !== node.kind) {
          patch.kind = derivedKind(value);
        }
        ctx.actions.patchNode(id, patch);
      },
      "textarea",
      2,
    ),
  );

  const main = h(document, "div", "pq-editor-actions");
  // data-field lets the panel give a button its focus back after a rebuild.
  const action = (key: string, label: string, onClick: () => void, extra = ""): void => {
    const button = h(document, "button", `pq-button${extra}`, label);
    button.type = "button";
    button.dataset.field = key;
    button.addEventListener("click", onClick);
    main.append(button);
  };
  action("addChild", ctx.t("editor.addChild"), () => ctx.actions.addChild(id), " pq-button--primary");
  const connecting = state.connectFrom === id;
  action("connect", ctx.t(connecting ? "editor.cancelConnect" : "editor.connect"), () =>
    ctx.actions.connect(connecting ? null : id),
  );
  body.append(main);

  body.append(
    textControl(
      document,
      "note",
      ctx.t("editor.note"),
      node.note ?? "",
      (value) => {
        ctx.actions.patchNode(id, { note: value });
      },
      "textarea",
      3,
    ),
  );
  const order = textControl(
    document,
    "step",
    ctx.t("editor.step"),
    node.step ? String(node.step) : "",
    (value) => {
      const number = Number.parseInt(value, 10);
      ctx.actions.patchNode(id, { step: Number.isFinite(number) ? number : null });
    },
    "number",
  );
  const orderInput = order.querySelector("input");
  if (orderInput) {
    orderInput.min = "1";
    orderInput.max = "99";
  }
  body.append(order, look, links);

  const shape = selectControl(
    document,
    "shape",
    ctx.t("editor.shape"),
    SHAPE_OPTIONS.map(
      (value) =>
        [value, value ? ctx.t(`shape.${value}`) : ctx.t("editor.auto")] as [string, string],
    ),
    node.shape ?? "",
    (value) => ctx.actions.patchNode(id, { shape: value }),
  );
  look.append(shape);

  const rule = textControl(document, "rule", ctx.t("editor.rule"), node.rule ?? "", (value) => {
    ctx.actions.patchNode(id, { rule: value });
  });
  const ids = rulebookIds(document);
  if (ids.length) {
    const listId = uniqueId("pq-rule-ids");
    const datalist = document.createElement("datalist");
    datalist.id = listId;
    for (const ruleId of ids) {
      const option = document.createElement("option");
      option.value = ruleId;
      datalist.append(option);
    }
    rule.append(datalist);
    const input = rule.querySelector("input");
    if (input) input.setAttribute("list", listId);
  }
  rule.append(h(document, "p", "pq-editor-hint", ctx.t("editor.ruleHint")));
  look.append(rule);

  const classes = h(document, "div", "pq-field");
  classes.append(h(document, "span", "pq-field-label", ctx.t("editor.class")));
  const chips = h(document, "div", "pq-editor-chips");
  for (const token of ["warn", "tip", "muted"]) {
    const active = (node.classes ?? []).includes(token);
    const chip = h(
      document,
      "button",
      active ? "pq-chip is-active" : "pq-chip",
      ctx.t(`editor.class.${token}`),
    );
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(active));
    chip.addEventListener("click", () => {
      const current = new Set(node.classes ?? []);
      if (current.has(token)) current.delete(token);
      else current.add(token);
      ctx.actions.patchNode(id, { classes: [...current] });
    });
    chips.append(chip);
  }
  classes.append(chips);
  look.append(classes);

  look.append(
    textControl(document, "group", ctx.t("editor.group"), node.group ?? "", (value) => {
      ctx.actions.patchNode(id, { group: value });
    }),
  );

  appendMedia(ctx, look, node);
  appendStart(ctx, links, state, node);
  appendOutgoing(ctx, links, state, node);
  appendIncoming(ctx, links, state, node);
  appendAddLink(ctx, links, state, node);

  const footer = h(document, "div", "pq-editor-footer");
  const deleteButton = h(
    document,
    "button",
    "pq-button pq-button--danger",
    ctx.t("editor.delete"),
  );
  deleteButton.type = "button";
  // The editor owns the two-click confirmation and its message.
  deleteButton.addEventListener("click", () => ctx.actions.removeNode(id));
  footer.append(deleteButton);
  if (node.pos || node.size) {
    const reset = h(document, "button", "pq-button", ctx.t("editor.resetPosition"));
    reset.type = "button";
    reset.addEventListener("click", () => ctx.actions.resetNode(id));
    footer.append(reset);
  }
  body.append(footer);
}
