import { emptyDoc, isDirection, isEdgeStyle } from "../../../model/types";
import { getMessages, mergeMessages } from "../../../i18n/translate";
import { LAYOUT_DEFAULTS } from "../../../layout";
import { defaultTheme, themeName } from "../../../theme/wear";
import type { ViewSettings } from "../../types";
import type { InteractionState, MotionPreference, ResolvedMotion } from "../../types";
import { cssPixels } from "./css-length";
import { createMeasure, windowOf } from "./dom";
import { mergeMessagePatches, preferredLocale } from "./messages";
import type { DiagramEventMap, DiagramEventName } from "../../types";
import type { DiagramCore, DiagramState, SettingsNumberKey } from "./types";

export const NUMBER_TOKENS = {
  fontSize: "--pq-tree-font-size",
  maxNodeWidth: "--pq-tree-max-node-width",
  rankGap: "--pq-tree-rank-gap",
  siblingGap: "--pq-tree-sibling-gap",
  padding: "--pq-tree-padding",
} as const;

/** The old name for the numeric setting keys. */
export type NumberSetting = SettingsNumberKey;

/** The fields that the first settings pass needs; no chrome yet. */
export type SettingsSeed = Pick<
  DiagramState,
  "element" | "document" | "options" | "preset" | "doc" | "messages"
>;

/**
 * The theme name goes to `data-theme` as written. `pandaqi` and `neutral`
 * ship in the stylesheet; a host can add its own block for any other name,
 * and an unthemed name still gets the neutral tokens from `.pq-tree`.
 */
export function resolveTheme(theme: string): string {
  return theme.trim() || "neutral";
}

export function resolveMotion(core: SettingsSeed, motion: MotionPreference): ResolvedMotion {
  if (motion === "full" || motion === "reduced" || motion === "none") return motion;
  try {
    return windowOf(core).matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "reduced"
      : "full";
  } catch {
    return "full";
  }
}

export function token(core: SettingsSeed, name: string): string {
  const view = core.document.defaultView;
  if (!view) return "";
  try {
    return view.getComputedStyle(core.element).getPropertyValue(name).trim();
  } catch {
    return "";
  }
}

export function hasWalk(core: Pick<DiagramState, "preset">): boolean {
  return core.preset?.features?.walk === true;
}

export function emit<K extends DiagramEventName>(
  core: Pick<DiagramState, "listeners">,
  name: K,
  data: DiagramEventMap[K],
): void {
  const listeners = core.listeners.get(name);
  if (listeners) for (const listener of listeners) listener(data as never);
}

export function initialSettings(core: SettingsSeed): ViewSettings {
  const meta = core.doc.meta;
  const defaults = core.preset?.defaults;
  const theme =
    themeName(core.options.theme) ?? meta.theme ?? defaults?.theme ?? defaultTheme(core.element);
  const directionValue =
    core.options.direction ?? meta.direction ?? defaults?.direction ?? "down";
  const fromMeta = meta.edgeStyle;
  const edgeValue =
    core.options.edgeStyle ??
    (isEdgeStyle(fromMeta) ? fromMeta : undefined) ??
    defaults?.edgeStyle ??
    LAYOUT_DEFAULTS.edgeStyle;
  const motion =
    core.options.motion ??
    (meta.motion as MotionPreference | undefined) ??
    defaults?.motion ??
    "auto";
  const numeric = (name: string, fallback: number): number => {
    return cssPixels(token(core, name)) ?? fallback;
  };
  return {
    theme: resolveTheme(theme),
    direction: isDirection(directionValue) ? directionValue : "down",
    fontSize:
      core.options.layout?.fontSize ??
      defaults?.fontSize ??
      numeric("--pq-tree-font-size", LAYOUT_DEFAULTS.fontSize),
    maxNodeWidth:
      core.options.layout?.maxNodeWidth ??
      defaults?.maxNodeWidth ??
      numeric("--pq-tree-max-node-width", LAYOUT_DEFAULTS.maxNodeWidth),
    rankGap:
      core.options.layout?.rankGap ??
      defaults?.rankGap ??
      numeric("--pq-tree-rank-gap", LAYOUT_DEFAULTS.rankGap),
    siblingGap:
      core.options.layout?.siblingGap ??
      defaults?.siblingGap ??
      numeric("--pq-tree-sibling-gap", LAYOUT_DEFAULTS.siblingGap),
    padding:
      core.options.layout?.padding ??
      defaults?.padding ??
      numeric("--pq-tree-padding", LAYOUT_DEFAULTS.padding),
    edgeStyle: isEdgeStyle(edgeValue) ? edgeValue : "curve",
    motion:
      motion === "full" || motion === "reduced" || motion === "none" ? motion : "auto",
    locale: core.messages.locale,
    detail: core.options.brief ? "brief" : "full",
    voice: core.options.voice === true,
    loopbacks:
      core.options.loopbacks ??
      (meta.loopbacks === "full"
        ? "full"
        : meta.loopbacks === "auto"
          ? "auto"
          : (core.options.preset?.defaults?.loopbacks ?? "full")),
  };
}

function initialInteraction(
  mode: "read" | "walk" | "edit",
  settings: ViewSettings,
  core: SettingsSeed,
): InteractionState {
  return {
    mode,
    view: core.options.view === "list" ? "list" : "tree",
    selected: null,
    path: [],
    walk: null,
    zoom: 1,
    pan: { x: 0, y: 0 },
    userZoomed: false,
    direction: settings.direction,
    theme: settings.theme,
    locale: settings.locale,
    motion: resolveMotion(core, settings.motion),
    settingsOpen: false,
    searchOpen: false,
    helpOpen: false,
  };
}

/**
 * Build the full state before any chrome. Every field has its real value, so
 * no placeholder cast is needed: messages, settings and the reader's place
 * are resolved here, and the controller adds the widgets.
 */
export function createState(
  element: HTMLElement,
  options: DiagramState["options"],
): DiagramState {
  const document = element.ownerDocument;
  const doc = options.doc ?? emptyDoc();
  const measureCache = new Map<string, number>();
  const mode =
    options.mode === "walk" ? "walk" : options.mode === "edit" ? "edit" : "read";
  const preset = options.preset;
  const customMessages = mergeMessagePatches(preset?.messages, options.messages);
  const base = { element, document, options, preset, doc, messages: getMessages("en") };
  const requested = preferredLocale({ ...base, customMessages });
  const table = mergeMessages(getMessages(requested), customMessages);
  const messages = { ...table, locale: requested };
  const settingsSeed: SettingsSeed = { ...base, messages };
  const settings = initialSettings(settingsSeed);
  return {
    element,
    document,
    options,
    preset,
    doc,
    fullDoc: doc,
    expanded: new Set(),
    diagnostics: [],
    metricSignature: "",
    measureCache,
    measure: options.measure ?? createMeasure(document, measureCache),
    layoutOptions: options.layout ?? {},
    messages,
    customMessages,
    requestedLocale: requested,
    messagesToken: 0,
    initialStep: options.step,
    initialStepDone: false,
    settings,
    defaults: { ...settings },
    state: initialInteraction(mode, settings, settingsSeed),
    modeRequest: mode,
    inlineSettings: new Set(),
    settingsKey: "",
    loadedSettingsKey: "",
    explicitSettings: new Set(),
    destroyed: false,
    fullscreen: false,
    detailPinned: false,
    hoverId: null,
    hoverSuppressedUntil: 0,
    ruleBindings: new Map(),
    listeners: new Map(),
    abort: new AbortController(),
    suppressClick: false,
    pointers: new Map(),
    toolbarVisible: options.toolbar !== false,
    settingsVisible: options.settings !== false,
    silentErrors: options.silentErrors === true,
    hooks: {
      selectNode: () => undefined,
      reloadMessages: () => undefined,
      onLocaleChange: () => undefined,
      redraw: () => undefined,
    },
  };
}

/**
 * Close the search and help panels. A document or detail change ends their
 * context, so the flags and the toolbar pressed state must move together.
 */
export function closePanels(core: DiagramCore): void {
  core.state.searchOpen = false;
  core.search.close();
  core.toolbar?.setSearchOpen(false);
  core.state.helpOpen = false;
  core.help.close();
  core.toolbar?.setHelpOpen(false);
}
