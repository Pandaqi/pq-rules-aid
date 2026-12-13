import type { GraphNode, Media, MediaPosition, NodeId, Port } from "../../model/types";
import { ARROWS, EDGE_DASHES, EDGE_STYLES, PORTS } from "../../model/types";
import { getStart, incoming, nodeById, outgoing } from "../../model/doc";
import { h } from "../../interact/dom";
import {
  MEDIA_OPTIONS,
  selectControl,
  textControl,
  type PanelContext,
} from "./fields";
import type { EditorPanelState } from "./types";

export function appendMedia(ctx: PanelContext, body: HTMLElement, node: GraphNode): void {
  const document = ctx.document;
  const fieldset = h(document, "fieldset", "pq-editor-fieldset");
  fieldset.append(h(document, "legend", "", ctx.t("editor.media")));
  const media = node.media;
  const commit = (patch: Partial<Media>): void => {
    const next: Media = {
      position: media?.position ?? "left",
      ...media,
      ...patch,
    };
    if (patch.position !== undefined) next.position = patch.position;
    if (!next.image && !next.icon) ctx.actions.patchNode(node.id, { media: null });
    else ctx.actions.patchNode(node.id, { media: next });
  };
  fieldset.append(
    textControl(document, "image", ctx.t("editor.image"), media?.image ?? "", (value) => {
      commit({ image: value.trim() || undefined });
    }),
  );
  fieldset.append(
    textControl(document, "imageAlt", ctx.t("editor.imageAlt"), media?.alt ?? "", (value) => {
      commit({ alt: value.trim() || undefined });
    }),
  );
  fieldset.append(
    textControl(document, "icon", ctx.t("editor.icon"), media?.icon ?? "", (value) => {
      commit({ icon: value.trim() || undefined });
    }),
  );
  fieldset.append(
    selectControl(
      document,
      "media",
      ctx.t("editor.position"),
      MEDIA_OPTIONS.map(
        (value) => [value, value ? ctx.t(`editor.media.${value}`) : ctx.t("editor.auto")] as [string, string],
      ),
      media?.position ?? "",
      (value) => commit({ position: (value || "left") as MediaPosition }),
    ),
  );
  const sizes = h(document, "div", "pq-editor-row");
  for (const [key, label] of [
    ["width", ctx.t("editor.width")],
    ["height", ctx.t("editor.height")],
  ] as const) {
    const field = textControl(
      document,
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

export function appendStart(
  ctx: PanelContext,
  body: HTMLElement,
  state: EditorPanelState,
  node: GraphNode,
): void {
  const document = ctx.document;
  const isStart = getStart(state.doc)?.id === node.id;
  const button = h(
    document,
    "button",
    "pq-button pq-button--small",
    isStart ? ctx.t("editor.isStart") : ctx.t("editor.setStart"),
  );
  button.type = "button";
  button.disabled = isStart;
  button.addEventListener("click", () => ctx.actions.setStart(node.id));
  body.append(button);
}

export function appendOutgoing(
  ctx: PanelContext,
  body: HTMLElement,
  state: EditorPanelState,
  node: GraphNode,
): void {
  const document = ctx.document;
  const edges = outgoing(state.doc, node.id);
  const section = h(document, "section", "pq-editor-section");
  section.append(h(document, "h3", "pq-editor-subtitle", ctx.t("editor.outgoing")));
  if (!edges.length) {
    section.append(h(document, "p", "pq-editor-hint", ctx.t("editor.noOutgoing")));
  }
  for (const edge of edges) {
    const target = nodeById(state.doc, edge.to);
    const row = h(document, "div", "pq-editor-edge");
    const head = h(document, "div", "pq-editor-edge-head");
    const targetSelect = document.createElement("select");
    targetSelect.dataset.field = "target";
    targetSelect.setAttribute("aria-label", ctx.t("editor.target"));
    for (const candidate of state.doc.nodes) {
      const option = document.createElement("option");
      option.value = candidate.id;
      option.textContent = candidate.text.slice(0, 60) || candidate.id;
      targetSelect.append(option);
    }
    targetSelect.value = edge.to;
    targetSelect.addEventListener("change", () => {
      ctx.actions.retarget(node.id, edge.to, targetSelect.value);
    });
    const remove = h(document, "button", "pq-icon-button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", ctx.t("editor.deleteEdge"));
    remove.title = ctx.t("editor.deleteEdge");
    remove.addEventListener("click", () => ctx.actions.removeEdge(node.id, edge.to));
    head.append(targetSelect, remove);
    row.append(head);
    row.append(
      textControl(
        document,
        "label",
        ctx.t("editor.label"),
        edge.label ?? "",
        (value) => ctx.actions.patchEdge(node.id, edge.to, { label: value }),
        "input",
      ),
    );
    row.append(
      textControl(
        document,
        "edgeIcon",
        ctx.t("editor.edgeIcon"),
        edge.icon ?? "",
        (value) => ctx.actions.patchEdge(node.id, edge.to, { icon: value }),
        "input",
      ),
    );
    const values = h(document, "div", "pq-editor-row");
    values.append(
      selectControl(
        document,
        "edgeStyle",
        ctx.t("editor.edgeStyle"),
        [
          ["", ctx.t("editor.default")],
          ...EDGE_STYLES.map((value) => [value, ctx.t(`edge.${value}`)] as [string, string]),
        ],
        edge.style ?? "",
        (value) =>
          ctx.actions.patchEdge(node.id, edge.to, {
            style: value ? (value as NonNullable<typeof edge.style>) : null,
          }),
      ),
    );
    values.append(
      selectControl(
        document,
        "edgeDash",
        ctx.t("editor.edgeDash"),
        [
          ["", ctx.t("editor.default")],
          ...EDGE_DASHES.map((value) => [value, ctx.t(`editor.dash.${value}`)] as [string, string]),
        ],
        edge.dash ?? "",
        (value) =>
          ctx.actions.patchEdge(node.id, edge.to, {
            dash: value ? (value as NonNullable<typeof edge.dash>) : null,
          }),
      ),
    );
    row.append(values);
    const arrowValues = h(document, "div", "pq-editor-row");
    arrowValues.append(
      selectControl(
        document,
        "arrow",
        ctx.t("editor.arrow"),
        [
          ["", ctx.t("editor.default")],
          ...ARROWS.map(
            (value) => [value, ctx.t(`editor.arrowValue.${value}`)] as [string, string],
          ),
        ],
        edge.arrow ?? "",
        (value) =>
          ctx.actions.patchEdge(node.id, edge.to, {
            arrow: value ? (value as NonNullable<typeof edge.arrow>) : null,
          }),
      ),
    );
    row.append(arrowValues);
    row.append(portControls(ctx, node.id, edge.to, edge.ports));
    row.append(
      h(
        document,
        "p",
        "pq-editor-hint",
        target ? ctx.t("editor.to", { text: target.text.slice(0, 60) }) : edge.to,
      ),
    );
    section.append(row);
  }
  body.append(section);
}

export function portControls(
  ctx: PanelContext,
  from: NodeId,
  to: NodeId,
  ports: { from: Port; to: Port } | undefined,
): HTMLElement {
  const document = ctx.document;
  const row = h(document, "div", "pq-editor-row");
  for (const key of ["from", "to"] as const) {
    const value = key === "from" ? ports?.from ?? "auto" : ports?.to ?? "auto";
    row.append(
      selectControl(
        document,
        key === "from" ? "fromPort" : "toPort",
        ctx.t(key === "from" ? "editor.fromPort" : "editor.toPort"),
        PORTS.map((port) => [port, ctx.t(`editor.port.${port}`)] as [string, string]),
        value,
        (next) => {
          const current = { from: ports?.from ?? "auto", to: ports?.to ?? "auto" } as {
            from: Port;
            to: Port;
          };
          current[key] = next as Port;
          ctx.actions.patchEdge(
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

export function appendIncoming(
  ctx: PanelContext,
  body: HTMLElement,
  state: EditorPanelState,
  node: GraphNode,
): void {
  const document = ctx.document;
  const edges = incoming(state.doc, node.id);
  if (!edges.length) return;
  const section = h(document, "section", "pq-editor-section");
  section.append(h(document, "h3", "pq-editor-subtitle", ctx.t("editor.incoming")));
  const list = h(document, "ul", "pq-editor-incoming");
  for (const edge of edges) {
    const source = nodeById(state.doc, edge.from);
    const item = h(document, "li");
    const text = source?.text.slice(0, 60) || edge.from;
    const button = h(document, "button", "pq-editor-link", text);
    button.type = "button";
    button.addEventListener("click", () => ctx.actions.select(edge.from));
    item.append(button);
    if (edge.label) item.append(h(document, "span", "pq-editor-hint", ` [${edge.label}]`));
    list.append(item);
  }
  section.append(list);
  body.append(section);
}

export function appendAddLink(
  ctx: PanelContext,
  body: HTMLElement,
  state: EditorPanelState,
  node: GraphNode,
): void {
  const document = ctx.document;
  const section = h(document, "section", "pq-editor-section");
  section.append(h(document, "h3", "pq-editor-subtitle", ctx.t("editor.addLink")));
  const row = h(document, "div", "pq-editor-row");
  const select = document.createElement("select");
  select.dataset.field = "linkTarget";
  select.setAttribute("aria-label", ctx.t("editor.target"));
  const taken = new Set(outgoing(state.doc, node.id).map((edge) => edge.to));
  for (const candidate of state.doc.nodes) {
    if (candidate.id === node.id || taken.has(candidate.id)) continue;
    const option = document.createElement("option");
    option.value = candidate.id;
    option.textContent = candidate.text.slice(0, 60) || candidate.id;
    select.append(option);
  }
  const add = h(document, "button", "pq-button pq-button--small", ctx.t("editor.add"));
  add.type = "button";
  add.disabled = select.options.length === 0;
  add.addEventListener("click", () => {
    if (select.value) ctx.actions.addLink(node.id, select.value);
  });
  row.append(select, add);
  section.append(row);
  body.append(section);
}

export function appendEdge(
  ctx: PanelContext,
  host: HTMLElement,
  state: EditorPanelState,
  edge: { from: NodeId; to: NodeId },
): void {
  const document = ctx.document;
  const body = h(document, "div", "pq-editor-body");
  host.append(body);
  const from = nodeById(state.doc, edge.from);
  const to = nodeById(state.doc, edge.to);
  body.append(
    h(
      document,
      "p",
      "pq-editor-hint",
      ctx.t("editor.edgeBetween", {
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
    textControl(document, "edgeLabel", ctx.t("editor.label"), data.label ?? "", (value) => {
      ctx.actions.patchEdge(edge.from, edge.to, { label: value });
    }),
    textControl(document, "edgeIcon", ctx.t("editor.edgeIcon"), data.icon ?? "", (value) => {
      ctx.actions.patchEdge(edge.from, edge.to, { icon: value });
    }),
    selectControl(
      document,
      "edgeStyle",
      ctx.t("editor.edgeStyle"),
      [
        ["", ctx.t("editor.default")],
        ...EDGE_STYLES.map((value) => [value, ctx.t(`edge.${value}`)] as [string, string]),
      ],
      data.style ?? "",
      (value) =>
        ctx.actions.patchEdge(edge.from, edge.to, {
          style: value ? (value as NonNullable<typeof data.style>) : null,
        }),
    ),
    selectControl(
      document,
      "edgeDash",
      ctx.t("editor.edgeDash"),
      [
        ["", ctx.t("editor.default")],
        ...EDGE_DASHES.map((value) => [value, ctx.t(`editor.dash.${value}`)] as [string, string]),
      ],
      data.dash ?? "",
      (value) =>
        ctx.actions.patchEdge(edge.from, edge.to, {
          dash: value ? (value as NonNullable<typeof data.dash>) : null,
        }),
    ),
    selectControl(
      document,
      "arrow",
      ctx.t("editor.arrow"),
      [
        ["", ctx.t("editor.default")],
        ...ARROWS.map(
          (value) => [value, ctx.t(`editor.arrowValue.${value}`)] as [string, string],
        ),
      ],
      data.arrow ?? "",
      (value) =>
        ctx.actions.patchEdge(edge.from, edge.to, {
          arrow: value ? (value as NonNullable<typeof data.arrow>) : null,
        }),
    ),
    portControls(ctx, edge.from, edge.to, data.ports),
  );
  const footer = h(document, "div", "pq-editor-footer");
  const remove = h(document, "button", "pq-button pq-button--danger", ctx.t("editor.deleteEdge"));
  remove.type = "button";
  remove.addEventListener("click", () => ctx.actions.removeEdge(edge.from, edge.to));
  footer.append(remove);
  body.append(footer);
}
