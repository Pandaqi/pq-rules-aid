import { h, uniqueId } from "../../interact/dom";
import { MEDIA_POSITIONS, SHAPES } from "../../model/types";
import type { EditorPanelActions } from "./types";

/** What a panel section needs from the panel around it. */
export interface PanelContext {
  readonly document: Document;
  readonly actions: EditorPanelActions;
  t(key: string, params?: Record<string, string | number>): string;
}

export const SHAPE_OPTIONS = ["", ...SHAPES] as const;
export const KIND_OPTIONS = ["auto", "action", "decision", "other"] as const;
export const MEDIA_OPTIONS = ["", ...MEDIA_POSITIONS] as const;

/** A folding part of the panel. The panel remembers which ones are open. */
export function panelGroup(document: Document, key: string, title: string): HTMLDetailsElement {
  const group = h(document, "details", "pq-editor-group");
  group.dataset.section = key;
  group.append(h(document, "summary", "", title));
  return group;
}

export function derivedKind(text: string): string {
  return text.trim().endsWith("?") ? "decision" : "action";
}

export function rulebookIds(document: Document): string[] {
  const ids: string[] = [];
  for (const element of document.querySelectorAll(
    "#rulebook-content h2[id], #rulebook-content h3[id], .rulebook-shell h2[id], .rulebook-shell h3[id]",
  )) {
    const id = element.getAttribute("id");
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function textControl(
  document: Document,
  key: string,
  labelText: string,
  value: string,
  commit: (value: string) => void,
  kind: "input" | "textarea" | "number" = "input",
  rows = 2,
): HTMLElement {
  const field = h(document, "div", "pq-field");
  const label = h(document, "label", "", labelText);
  const id = uniqueId(`pq-editor-${key}`);
  label.htmlFor = id;
  const control =
    kind === "textarea" ? h(document, "textarea") : h(document, "input");
  control.id = id;
  control.dataset.field = key;
  if (kind === "number") {
    (control as HTMLInputElement).type = "number";
    (control as HTMLInputElement).min = "8";
    (control as HTMLInputElement).max = "800";
  }
  if (kind === "textarea") (control as HTMLTextAreaElement).rows = rows;
  control.value = value;
  // A change is followed by a blur. Save one value once, so Undo is one press.
  let saved = value;
  const save = (): void => {
    if (control.value === saved) return;
    saved = control.value;
    commit(control.value);
  };
  control.addEventListener("change", save);
  control.addEventListener("blur", save);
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

export function selectControl(
  document: Document,
  key: string,
  labelText: string,
  options: [string, string][],
  value: string,
  commit: (value: string) => void,
): HTMLElement {
  const field = h(document, "div", "pq-field");
  const label = h(document, "label", "", labelText);
  const id = uniqueId(`pq-editor-${key}`);
  label.htmlFor = id;
  const select = document.createElement("select");
  select.id = id;
  select.dataset.field = key;
  for (const [optionValue, text] of options) {
    const option = document.createElement("option");
    option.value = optionValue;
    option.textContent = text;
    select.append(option);
  }
  select.value = value;
  select.addEventListener("change", () => commit(select.value));
  field.append(label, select);
  return field;
}
