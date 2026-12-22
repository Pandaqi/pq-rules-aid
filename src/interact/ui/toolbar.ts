import { ToolbarMenu } from "./toolbar-menu";
import type { Messages } from "../../i18n/types";
import { translate } from "../../i18n/translate";
import type { ViewKind } from "../types";
import { controlButton, h, setControlLabel, svgIcon, TOOLBAR_ICONS } from "../dom";

export type ToolbarAction =
  | "view-tree"
  | "view-list"
  | "fit"
  | "zoom-out"
  | "zoom-in"
  | "rotate"
  | "fullscreen"
  | "search"
  | "help"
  | "settings"
  | "voice"
  | "play"
  | "stop"
  | "print";

interface ToolbarOptions {
  walk: boolean;
  settings: boolean;
  voice: boolean;
  onAction: (action: ToolbarAction) => void;
}

/**
 * Plain HTML toolbar. It owns roving focus between its buttons and exposes
 * state through aria-pressed; the controller owns everything else.
 */
export class Toolbar {
  readonly element: HTMLDivElement;
  private readonly document: Document;
  private readonly options: ToolbarOptions;
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly labels: Partial<Record<ToolbarAction, HTMLButtonElement>> = {};
  private messages: Messages;
  private view: ViewKind = "tree";
  private playing = false;
  private fullscreen = false;
  private settingsOpen = false;
  private searchOpen = false;
  private helpOpen = false;
  private voice = false;
  private menu?: ToolbarMenu;

  constructor(document: Document, messages: Messages, options: ToolbarOptions) {
    this.document = document;
    this.messages = messages;
    this.options = options;
    this.element = h(document, "div", "pq-toolbar");
    this.element.setAttribute("role", "toolbar");
    this.element.setAttribute("aria-label", this.t("toolbar.label"));
    this.build();
    this.element.addEventListener("keydown", (event) => this.onKeyDown(event));
    this.element.addEventListener("focusin", (event) => {
      const target = (event.target as Element | null)?.closest<HTMLButtonElement>("button");
      if (!target || target.disabled || target.closest("[hidden]")) return;
      this.makeRoving(target);
    });
  }

  setMessages(messages: Messages): void {
    this.messages = messages;
    this.element.setAttribute("aria-label", this.t("toolbar.label"));
    this.updateLabels();
    this.updatePressed();
  }

  setView(view: ViewKind): void {
    this.view = view;
    this.updatePressed();
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
    this.updatePlay();
  }

  setFullscreen(fullscreen: boolean): void {
    this.fullscreen = fullscreen;
    this.element
      .querySelector<HTMLButtonElement>('[data-action="fullscreen"]')
      ?.setAttribute("aria-pressed", String(fullscreen));
  }

  setSettingsOpen(open: boolean): void {
    this.settingsOpen = open;
    this.element
      .querySelector<HTMLButtonElement>('[data-action="settings"]')
      ?.setAttribute("aria-pressed", String(open));
  }

  setSearchOpen(open: boolean): void {
    this.searchOpen = open;
    this.labels.search?.setAttribute("aria-pressed", String(open));
  }

  setHelpOpen(open: boolean): void {
    this.helpOpen = open;
    this.labels.help?.setAttribute("aria-pressed", String(open));
  }

  setSettingsVisible(visible: boolean): void {
    this.options.settings = visible;
    const button = this.labels.settings;
    if (button) button.hidden = !visible;
    if (!visible) button?.setAttribute("aria-pressed", "false");
    this.syncRoving();
  }

  setVoice(enabled: boolean): void {
    this.voice = enabled;
    this.labels.voice?.setAttribute("aria-pressed", String(enabled));
  }

  private t(key: string): string {
    return translate(this.messages, key);
  }

  private build(): void {
    const viewGroup = h(this.document, "div", "pq-toolbar-group");
    viewGroup.setAttribute("role", "group");
    viewGroup.setAttribute("aria-label", this.t("toolbar.groupView"));
    this.add(viewGroup, "view-tree", "tree");
    this.add(viewGroup, "view-list", "list");
    viewGroup.classList.add("pq-toolbar-group--view");
    this.element.append(viewGroup);

    const zoomGroup = h(this.document, "div", "pq-toolbar-group pq-toolbar-group--zoom");
    zoomGroup.setAttribute("role", "group");
    zoomGroup.setAttribute("aria-label", this.t("toolbar.groupZoom"));
    this.add(zoomGroup, "zoom-out", "zoomOut");
    this.add(zoomGroup, "fit", "fit");
    this.add(zoomGroup, "zoom-in", "zoomIn");
    this.element.append(zoomGroup);

    // Only finding a step stays in the bar. Everything rarer sits behind "More".
    const actionGroup = h(this.document, "div", "pq-toolbar-group pq-toolbar-group--actions");
    actionGroup.setAttribute("role", "group");
    actionGroup.setAttribute("aria-label", this.t("toolbar.groupActions"));
    this.add(actionGroup, "search", "search");
    this.menu = new ToolbarMenu(this.document, this.t("toolbar.more"));
    for (const action of ["rotate", "fullscreen", "settings", "voice", "help", "print"] as const) {
      this.add(this.menu.list, action, action);
    }
    this.buttons.splice(this.buttons.indexOf(this.labels.rotate!), 0, this.menu.toggle);
    if (this.labels.voice) this.labels.voice.hidden = !this.options.voice;
    actionGroup.append(this.menu.toggle, this.menu.list);
    this.element.append(actionGroup);

    if (this.options.walk) {
      const walkGroup = h(this.document, "div", "pq-toolbar-group pq-toolbar-group--walk");
      walkGroup.setAttribute("role", "group");
      walkGroup.setAttribute("aria-label", this.t("toolbar.play"));
      this.add(walkGroup, "play", "play", "pq-button pq-button--primary");
      this.element.append(walkGroup);
    } else {
      this.element.querySelector('[data-action="play"]')?.remove();
    }

    this.labels.play?.classList.add("pq-button--play");
    this.syncRoving();
    this.updateLabels();
    this.updatePressed();
  }

  private add(
    parent: HTMLElement,
    action: ToolbarAction,
    icon: string,
    className = "pq-button",
  ): void {
    const key =
      action === "view-tree"
        ? "tree"
        : action === "view-list"
          ? "list"
          : action === "zoom-in"
            ? "zoomIn"
            : action === "zoom-out"
              ? "zoomOut"
              : action === "settings"
                ? "display"
                : action;
    const button = controlButton(this.document, this.t(`toolbar.${key}`), icon, className);
    button.dataset.action = action;
    button.addEventListener("click", () => {
      this.options.onAction(action === "play" && this.playing ? "stop" : action);
    });
    this.buttons.push(button);
    this.labels[action] = button;
    parent.append(button);
  }

  private updateLabels(): void {
    const map: Record<ToolbarAction, string> = {
      "view-tree": "toolbar.tree",
      "view-list": "toolbar.list",
      fit: "toolbar.fit",
      "zoom-out": "toolbar.zoomOut",
      "zoom-in": "toolbar.zoomIn",
      rotate: "toolbar.rotate",
      fullscreen: "toolbar.fullscreen",
      search: "toolbar.search",
      help: "toolbar.help",
      settings: "toolbar.display",
      voice: "toolbar.voice",
      play: "toolbar.play",
      stop: "toolbar.stop",
      print: "toolbar.print",
    };
    for (const action of Object.keys(map) as ToolbarAction[]) {
      const button = this.labels[action];
      if (button) setControlLabel(button, this.t(map[action]));
    }
    this.menu?.setLabel(this.t("toolbar.more"));
    this.updatePlay();
    this.element
      .querySelectorAll<HTMLElement>(".pq-toolbar-group[role='group']")
      .forEach((group, index) => {
        group.setAttribute(
          "aria-label",
          index === 0
            ? this.t("toolbar.groupView")
            : index === 1
              ? this.t("toolbar.groupZoom")
              : this.t("toolbar.groupActions"),
        );
      });
  }

  private updatePlay(): void {
    const button = this.labels.play;
    if (!button) return;
    const key = this.playing ? "toolbar.stop" : "toolbar.play";
    button.dataset.action = this.playing ? "stop" : "play";
    button.setAttribute("aria-pressed", String(this.playing));
    setControlLabel(button, this.t(key));
    const label = button.querySelector(".pq-control-label");
    const icon = svgIcon(this.document, TOOLBAR_ICONS[this.playing ? "stop" : "play"]);
    const old = button.querySelector("svg");
    if (old) old.replaceWith(icon);
    else button.prepend(icon);
    if (label) button.append(label);
  }

  private updatePressed(): void {
    this.labels["view-tree"]?.setAttribute("aria-pressed", String(this.view === "tree"));
    this.labels["view-list"]?.setAttribute("aria-pressed", String(this.view === "list"));
    this.labels.fullscreen?.setAttribute("aria-pressed", String(this.fullscreen));
    this.labels.search?.setAttribute("aria-pressed", String(this.searchOpen));
    this.labels.help?.setAttribute("aria-pressed", String(this.helpOpen));
    this.labels.settings?.setAttribute("aria-pressed", String(this.settingsOpen));
    this.labels.voice?.setAttribute("aria-pressed", String(this.voice));
  }

  /** Focus a button, or "More" when the button is tucked inside it. */
  focus(action: ToolbarAction): void {
    const button = this.labels[action];
    if (!button) return;
    const target = button.closest("[hidden]") ? this.menu?.toggle : button;
    target?.focus();
  }

  private visibleButtons(): HTMLButtonElement[] {
    return this.buttons.filter(
      (button) => !button.hidden && !button.closest<HTMLElement>("[hidden]"),
    );
  }

  private makeRoving(button: HTMLButtonElement): void {
    for (const candidate of this.buttons) candidate.tabIndex = candidate === button ? 0 : -1;
  }

  private syncRoving(): void {
    const visible = this.visibleButtons();
    if (!visible.length) return;
    const current = visible.find((button) => button.tabIndex === 0) ?? visible[0];
    this.makeRoving(current);
  }

  private onKeyDown(event: KeyboardEvent): void {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button");
    if (!button) return;
    const visible = this.visibleButtons();
    const index = visible.indexOf(button);
    if (index < 0) return;
    let next = -1;
    const menu = this.menu;
    if (event.key === "Escape" && menu?.isOpen) {
      event.preventDefault();
      event.stopPropagation();
      menu.close();
      menu.toggle.focus();
      return;
    }
    const inMenu = !!menu?.list.contains(button);
    const forward = event.key === "ArrowRight" || (inMenu && event.key === "ArrowDown");
    const back = event.key === "ArrowLeft" || (inMenu && event.key === "ArrowUp");
    if (forward) next = (index + 1) % visible.length;
    else if (back) next = (index - 1 + visible.length) % visible.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = visible.length - 1;
    if (next < 0) return;
    event.preventDefault();
    this.makeRoving(visible[next]);
    visible[next].focus();
  }
}
