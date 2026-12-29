import type { Key, Problem, Setting } from "../../../core/types.ts";
import { items, lines } from "../../../core/values.ts";
import { make } from "../dom.ts";
import type { Words } from "../locale.ts";

export interface Field {
  doc: Document;
  words: Words;
  id: string;
  name: string;
  label: string;
  value: string;
  key?: Key;
  problem?: Problem;
  long?: boolean;
  code?: boolean;
}

export const MANY = ["list", "rows", "pairs", "auto"];

export function shownValue(key: Key, settings: Setting[]): string {
  if (!settings.length) return "";
  if (!MANY.includes(key.is)) return settings.at(-1)!.value;
  if (settings.length === 1) return settings[0]!.value;
  const stacked = key.is === "rows" || lines(settings).length > settings.length;
  return stacked ? lines(settings).join("\n") : items(settings).join(" | ");
}

const option = (doc: Document, value: string, label: string) => make(doc, "option", { value, "data-key": value }, label);

function choices(field: Field): string[] | undefined {
  if (field.key?.is === "choice") return field.key.choices;
  if (field.key?.is === "yesno") return [field.words.yes, field.words.no];
  return undefined;
}

function control(field: Field): HTMLElement {
  const { doc, value } = field;
  const list = choices(field);
  if (list) {
    const all = ["", ...list, ...(value && !list.includes(value) ? [value] : [])];
    const select = make(doc, "select", {}, ...all.map((word) => option(doc, word, word || "–")));
    select.value = value;
    return select;
  }
  if (field.long || field.key?.is === "rows" || value.includes("\n")) {
    const rows = Math.min(12, Math.max(2, value.split("\n").length));
    const area = make(doc, "textarea", { rows: `${rows}`, ...(field.code && { class: "ws-code-field" }) });
    area.value = value;
    return area;
  }
  const hint = field.key?.is === "duration" ? "90s, 20m" : field.key?.is === "date" ? "2026-12-28" : "";
  const input = make(doc, "input", { type: "text", autocomplete: "off", ...(hint && { placeholder: hint }) });
  input.value = value;
  return input;
}

export function fieldRow(field: Field): HTMLElement {
  const { doc, id, name, problem, key } = field;
  const input = control(field) as HTMLInputElement;
  const help = key?.help ? make(doc, "small", { id: `${id}-help`, "data-key": "help" }, key.help) : undefined;
  const bad = problem ? make(doc, "span", { id: `${id}-bad`, class: `ws-${problem.level}`, "data-key": "bad" }, `${problem.why}. ${problem.fix}`) : undefined;
  const about = [help?.id, bad?.id].filter(Boolean).join(" ");
  for (const [attribute, value] of Object.entries({ id, "data-field": name, "data-value": input.value, "data-key": "control" }))
    input.setAttribute(attribute, value);
  if (about) input.setAttribute("aria-describedby", about);
  if (problem?.level === "error") input.setAttribute("aria-invalid", "true");
  const row = make(doc, "div", { class: "ws-field", "data-key": name }, make(doc, "label", { for: id, "data-key": "label" }, field.label), input);
  if (key?.is === "color" && /^#[0-9a-f]{6}$/i.test(field.value)) {
    const picker = make(doc, "input", { type: "color", "data-color": name, "data-key": "picker", "aria-label": `${field.words.pick} ${field.label}` });
    picker.value = field.value;
    row.append(picker);
  }
  if (help) row.append(help);
  if (bad) row.append(bad);
  return row;
}
