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
  body.append(kindField);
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
    body.append(custom);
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
  body.append(shape);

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
  body.append(rule);

  const classes = h(document, "div", "pq-field");
  classes.append(h(document, "span", "pq-field-label", ctx.t("editor.class")));
  const chips = h(document, "div", "pq-editor-chips");
  for (const token of ["warn", "tip", "muted"]) {
    const active = (node.classes ?? []).includes(token);
    const chip = h(document, "button", active ? "pq-chip is-active" : "pq-chip", token);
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
  body.append(classes);

  body.append(
    textControl(document, "group", ctx.t("editor.group"), node.group ?? "", (value) => {
      ctx.actions.patchNode(id, { group: value });
    }),
  );

  appendMedia(ctx, body, node);
  appendStart(ctx, body, state, node);
  appendOutgoing(ctx, body, state, node);
  appendIncoming(ctx, body, state, node);
  appendAddLink(ctx, body, state, node);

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
