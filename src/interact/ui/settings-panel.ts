import type { Direction, EdgeStyle } from "../../model/types";
import type { DetailLevel, LoopbackStyle } from "../types";
import type { Messages } from "../../i18n/types";
import { localeName, translate } from "../../i18n/translate";
import type { ViewSettings } from "../types";
import { controlButton, h, uniqueId } from "../dom";

interface SettingsActions {
  onChange: (patch: Partial<ViewSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

type NumberKey = "fontSize" | "maxNodeWidth" | "rankGap" | "siblingGap" | "padding";

const NUMBER_FIELDS: {
  key: NumberKey;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "fontSize", label: "settings.fontSize", min: 11, max: 22, step: 1 },
  { key: "maxNodeWidth", label: "settings.maxNodeWidth", min: 140, max: 360, step: 4 },
  { key: "rankGap", label: "settings.rankGap", min: 24, max: 120, step: 2 },
  { key: "siblingGap", label: "settings.siblingGap", min: 12, max: 80, step: 2 },
  { key: "padding", label: "settings.padding", min: 8, max: 64, step: 2 },
];

const DIRECTIONS: Direction[] = ["down", "right", "up", "left"];
const EDGES: EdgeStyle[] = ["curve", "orthogonal", "straight"];
const MOTIONS: ViewSettings["motion"][] = ["auto", "full", "reduced", "none"];
const DETAILS: DetailLevel[] = ["brief", "medium", "full"];
const LOOPBACKS: LoopbackStyle[] = ["auto", "full"];

/** The display panel: one control per serializable ViewSettings field. */
export class SettingsPanel {
  readonly element: HTMLElement;
  private readonly document: Document;
  private readonly actions: SettingsActions;
  private readonly titleId = uniqueId("pq-settings-title");
  private messages: Messages;
  private settings: ViewSettings;
  private readonly locales: string[];
  private readonly outputs = new Map<NumberKey, HTMLOutputElement>();
  private readonly inputs = new Map<NumberKey, HTMLInputElement>();
  private timer: number | undefined;

  constructor(
    document: Document,
    messages: Messages,
    settings: ViewSettings,
    locales: string[],
    actions: SettingsActions,
  ) {
    this.document = document;
    this.messages = messages;
    this.settings = settings;
    this.locales = locales;
    this.actions = actions;
    this.element = h(document, "aside", "pq-settings");
    this.element.hidden = true;
    this.element.setAttribute("role", "region");
    this.element.setAttribute("aria-labelledby", this.titleId);
    this.render();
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
    this.render();
  }

  setValues(settings: ViewSettings): void {
    this.settings = settings;
    for (const field of NUMBER_FIELDS) {
      const input = this.inputs.get(field.key);
      const output = this.outputs.get(field.key);
      if (input) input.value = String(settings[field.key]);
      if (output) output.textContent = `${settings[field.key]} px`;
    }
    const theme = this.element.querySelector<HTMLSelectElement>("[data-setting='theme']");
    if (theme) this.ensureOption(theme, settings.theme, settings.theme);
    if (theme) theme.value = settings.theme;
    const direction = this.element.querySelector<HTMLSelectElement>("[data-setting='direction']");
    if (direction) direction.value = settings.direction;
    const edge = this.element.querySelector<HTMLSelectElement>("[data-setting='edgeStyle']");
    if (edge) edge.value = settings.edgeStyle;
    const motion = this.element.querySelector<HTMLSelectElement>("[data-setting='motion']");
    if (motion) motion.value = settings.motion;
    const detail = this.element.querySelector<HTMLSelectElement>("[data-setting='detail']");
    if (detail) detail.value = settings.detail;
    const loopbacks = this.element.querySelector<HTMLSelectElement>("[data-setting='loopbacks']");
    if (loopbacks) loopbacks.value = settings.loopbacks;
    const locale = this.element.querySelector<HTMLSelectElement>("[data-setting='locale']");
    if (locale) locale.value = settings.locale;
  }

  private t(key: string): string {
    return translate(this.messages, key);
  }

  private render(): void {
    this.outputs.clear();
    this.inputs.clear();
    this.element.replaceChildren();
    this.element.setAttribute("aria-labelledby", this.titleId);

    const header = h(this.document, "div", "pq-settings-head");
    const title = h(this.document, "h2", "pq-settings-title", this.t("settings.title"));
    title.id = this.titleId;
    const close = controlButton(this.document, this.t("settings.close"), "close", "pq-icon-button");
    close.addEventListener("click", () => this.actions.onClose());
    header.append(title, close);
    this.element.append(header);

    const form = h(this.document, "form", "pq-settings-form");
    form.addEventListener("submit", (event) => event.preventDefault());
    const fold = h(this.document, "details", "pq-settings-more");
    fold.append(h(this.document, "summary", "", this.t("settings.layout")));
    const select = (key: keyof ViewSettings, label: string, options: [string, string][]) =>
      this.selectField(key, label, options);
    const number = (key: NumberKey): HTMLElement =>
      this.numberField(NUMBER_FIELDS.find((field) => field.key === key)!);

    form.append(
      select("theme", "settings.theme", this.themeOptions()),
      number("fontSize"),
      select(
        "detail",
        "settings.detail",
        DETAILS.map((value) => [value, this.t(`settings.detail.${value}`)]),
      ),
    );
    if (this.locales.length > 1) {
      form.append(
        select(
          "locale",
          "settings.locale",
          this.locales.map((value) => [value, localeName(value)]),
        ),
      );
    }
    fold.append(
      select(
        "direction",
        "settings.direction",
        DIRECTIONS.map((value) => [value, this.t(`direction.${value}`)]),
      ),
      number("maxNodeWidth"),
      number("rankGap"),
      number("siblingGap"),
      number("padding"),
      select(
        "edgeStyle",
        "settings.edgeStyle",
        EDGES.map((value) => [value, this.t(`edge.${value}`)]),
      ),
      select(
        "loopbacks",
        "settings.loopbacks",
        LOOPBACKS.map((value) => [value, this.t(`loopbacks.${value}`)]),
      ),
      select(
        "motion",
        "settings.motion",
        MOTIONS.map((value) => [value, this.t(`motion.${value}`)]),
      ),
    );
    form.append(fold);

    const footer = h(this.document, "div", "pq-settings-actions");
    const reset = h(this.document, "button", "pq-button", this.t("settings.reset"));
    reset.type = "button";
    reset.addEventListener("click", () => this.actions.onReset());
    footer.append(reset);
    form.append(footer);
    this.element.append(form);
    this.setValues(this.settings);
  }

  private themeOptions(): [string, string][] {
    const values: [string, string][] = [
      ["pandaqi", this.t("settings.theme.pandaqi")],
      ["playful", this.t("settings.theme.playful")],
      ["neutral", this.t("settings.theme.neutral")],
    ];
    if (!values.some(([value]) => value === this.settings.theme)) {
      values.push([this.settings.theme, this.settings.theme]);
    }
    return values;
  }

  private selectField(
    key: keyof ViewSettings,
    labelKey: string,
    options: [string, string][],
  ): HTMLElement {
    const field = h(this.document, "div", "pq-field");
    const id = uniqueId(`pq-${key}`);
    const label = h(this.document, "label", "", this.t(labelKey));
    label.htmlFor = id;
    const select = h(this.document, "select");
    select.id = id;
    select.dataset.setting = key;
    for (const [value, text] of options) {
      const option = h(this.document, "option", "", text);
      option.value = value;
      select.append(option);
    }
    select.value = String(this.settings[key]);
    select.addEventListener("change", () => {
      if (key === "direction") {
        this.actions.onChange({ direction: select.value as Direction });
      } else if (key === "edgeStyle") {
        this.actions.onChange({ edgeStyle: select.value as EdgeStyle });
      } else if (key === "motion") {
        this.actions.onChange({ motion: select.value as ViewSettings["motion"] });
      } else if (key === "detail") {
        this.actions.onChange({ detail: select.value as DetailLevel });
      } else if (key === "loopbacks") {
        this.actions.onChange({ loopbacks: select.value as LoopbackStyle });
      } else if (key === "locale") {
        this.actions.onChange({ locale: select.value });
      } else if (key === "theme") {
        this.actions.onChange({ theme: select.value });
      }
    });
    field.append(label, select);
    return field;
  }

  private numberField(field: (typeof NUMBER_FIELDS)[number]): HTMLElement {
    const wrapper = h(this.document, "div", "pq-field pq-field--range");
    const id = uniqueId(`pq-${field.key}`);
    const labelRow = h(this.document, "div", "pq-field-label");
    const label = h(this.document, "label", "", this.t(field.label));
    label.htmlFor = id;
    const output = h(this.document, "output", "pq-field-value", `${this.settings[field.key]} px`);
    output.htmlFor = id;
    labelRow.append(label, output);

    const input = h(this.document, "input");
    input.type = "range";
    input.id = id;
    input.dataset.setting = field.key;
    input.min = String(field.min);
    input.max = String(field.max);
    input.step = String(field.step);
    input.value = String(this.settings[field.key]);
    const apply = (): void => {
      const value = Number(input.value);
      output.textContent = `${value} px`;
      this.actions.onChange({ [field.key]: value } as Partial<ViewSettings>);
    };
    input.addEventListener("input", () => {
      output.textContent = `${input.value} px`;
      if (this.timer) this.document.defaultView?.clearTimeout(this.timer);
      const view = this.document.defaultView;
      this.timer = view?.setTimeout(apply, 120);
    });
    input.addEventListener("change", () => {
      if (this.timer) this.document.defaultView?.clearTimeout(this.timer);
      this.timer = undefined;
      apply();
    });
    this.inputs.set(field.key, input);
    this.outputs.set(field.key, output);
    wrapper.append(labelRow, input);
    return wrapper;
  }

  private ensureOption(select: HTMLSelectElement, value: string, text: string): void {
    if ([...select.options].some((option) => option.value === value)) return;
    const option = h(this.document, "option", "", text);
    option.value = value;
    select.append(option);
  }
}
