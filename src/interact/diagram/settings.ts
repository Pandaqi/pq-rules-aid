import { isDirection, isEdgeStyle } from "../../model/types";
import { getStart } from "../../model/doc";
import { briefDoc, isLargeTree } from "../../model/brief";
import { LAYOUT_DEFAULTS } from "../../layout";
import type { LayoutOptions } from "../../layout/contract";
import { normalizeLocale } from "../../i18n/direction";
import type { MotionPreference, ResolvedMotion, ViewSettings } from "../types";
import {
  applyHostLanguage,
  clamp,
  emit,
  hashDoc,
  localeFor,
  NUMBER_TOKENS,
  windowOf,
  type DiagramCore,
  type NumberSetting,
} from "./core";
import { draw } from "./present";

/**
 * The theme name goes to `data-theme` as written. `pandaqi` and `neutral`
 * ship in the stylesheet; a host can add its own block for any other name,
 * and an unthemed name still gets the neutral tokens from `.pq-tree`.
 */
export function resolveTheme(theme: string): string {
  return theme.trim() || "neutral";
}

export function resolveMotion(core: DiagramCore, motion: MotionPreference): ResolvedMotion {
  if (motion === "full" || motion === "reduced" || motion === "none") return motion;
  try {
    return windowOf(core).matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "reduced"
      : "full";
  } catch {
    return "full";
  }
}

export function token(core: DiagramCore, name: string): string {
  const view = core.document.defaultView;
  if (!view) return "";
  try {
    return view.getComputedStyle(core.element).getPropertyValue(name).trim();
  } catch {
    return "";
  }
}

export function initialSettings(core: DiagramCore): ViewSettings {
  const meta = core.doc.meta;
  const defaults = core.preset?.defaults;
  const theme = core.options.theme ?? meta.theme ?? defaults?.theme ?? "pandaqi";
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
    const raw = token(core, name);
    const value = parseFloat(raw);
    return Number.isFinite(value) ? value : fallback;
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
    motion: motion === "full" || motion === "reduced" || motion === "none" ? motion : "auto",
    locale: core.messages.locale,
    detail: core.options.brief ? "brief" : "full",
    loopbacks:
      core.options.loopbacks ??
      (meta.loopbacks === "full"
        ? "full"
        : meta.loopbacks === "auto"
          ? "auto"
          : (core.options.preset?.defaults?.loopbacks ?? "full")),
  };
}

export function sanitize(core: DiagramCore, settings: ViewSettings): ViewSettings {
  const direction = isDirection(settings.direction) ? settings.direction : "down";
  const edgeStyle = isEdgeStyle(settings.edgeStyle) ? settings.edgeStyle : "curve";
  const motion: MotionPreference =
    settings.motion === "full" ||
    settings.motion === "reduced" ||
    settings.motion === "none" ||
    settings.motion === "auto"
      ? settings.motion
      : "auto";
  return {
    theme: resolveTheme(String(settings.theme || "neutral")),
    direction,
    fontSize: clamp(Math.round(Number(settings.fontSize) || 15), 11, 22),
    maxNodeWidth: clamp(Math.round(Number(settings.maxNodeWidth) || 240), 140, 360),
    rankGap: clamp(Math.round(Number(settings.rankGap) || 56), 24, 120),
    siblingGap: clamp(Math.round(Number(settings.siblingGap) || 28), 12, 80),
    padding: clamp(Math.round(Number(settings.padding) || 24), 8, 64),
    edgeStyle,
    motion,
    locale: localeFor(core, settings.locale || core.messages.locale),
    detail: settings.detail === "brief" ? "brief" : "full",
    loopbacks: settings.loopbacks === "full" ? "full" : "auto",
  };
}

export function writeNumeric(core: DiagramCore, key: NumberSetting, value: number): void {
  core.element.style.setProperty(NUMBER_TOKENS[key], `${value}px`);
  core.inlineSettings.add(key);
}

export function applySettingsAttributes(core: DiagramCore): void {
  core.element.setAttribute("data-theme", resolveTheme(core.settings.theme));
  core.element.setAttribute("data-direction", core.settings.direction);
  core.element.setAttribute("data-motion", resolveMotion(core, core.settings.motion));
  if (resolveMotion(core, core.settings.motion) !== "full") {
    core.element.removeAttribute("data-intro");
  }
  const startId = getStart(core.doc)?.id ?? "";
  core.element.setAttribute("data-start", startId);
  if (!startId) core.element.removeAttribute("data-start");
  core.state.theme = core.settings.theme;
  core.state.direction = core.settings.direction;
  core.state.locale = core.settings.locale;
  core.state.motion = resolveMotion(core, core.settings.motion);
  core.toolbar?.setSettingsVisible(core.settingsVisible);
  applyHostLanguage(core);
}

export function setSettings(core: DiagramCore, patch: Partial<ViewSettings>): void {
  for (const key of Object.keys(patch) as (keyof ViewSettings)[]) {
    core.explicitSettings.add(key);
  }
  const next = sanitize(core, { ...core.settings, ...patch });
  const localeChanged = next.locale !== core.settings.locale;
  const directionChanged = next.direction !== core.settings.direction;
  const detailChanged = next.detail !== core.settings.detail;
  core.settings = next;
  if (detailChanged) {
    core.doc = next.detail === "brief" ? briefDoc(core.fullDoc) : core.fullDoc;
    core.state.selected = null;
    core.state.path = [];
    core.state.walk = null;
    core.state.mode = "read";
    core.modeRequest = "read";
    core.detail.close();
    core.walkBar.hide();
    core.toolbar?.setPlaying(false);
  }
  for (const key of Object.keys(patch) as (keyof ViewSettings)[]) {
    if (key in NUMBER_TOKENS) {
      const numeric = key as NumberSetting;
      writeNumeric(core, numeric, next[numeric]);
    }
  }
  applySettingsAttributes(core);
  if (localeChanged) {
    core.hooks.reloadMessages();
    core.hooks.onLocaleChange(core.settings.locale);
  }
  core.settingsPanel.setValues(core.settings);
  // Rotating always fits; other setting changes keep a manual zoom.
  draw(core, directionChanged || !core.state.userZoomed);
  persist(core);
  emit(core, "settings", { settings: getSettings(core) });
}

export function resetSettings(core: DiagramCore): void {
  for (const key of core.inlineSettings) {
    core.element.style.removeProperty(NUMBER_TOKENS[key]);
  }
  core.inlineSettings.clear();
  const previousLocale = core.settings.locale;
  core.settings = { ...core.defaults };
  core.explicitSettings.clear();
  core.doc = core.fullDoc;
  applyDocMeta(core);
  core.doc = core.settings.detail === "brief" ? briefDoc(core.fullDoc) : core.fullDoc;
  applySettingsAttributes(core);
  core.hooks.reloadMessages();
  if (normalizeLocale(previousLocale) !== normalizeLocale(core.settings.locale)) {
    core.hooks.onLocaleChange(core.settings.locale);
  }
  core.settingsPanel.setValues(core.settings);
  draw(core, true);
  clearPersisted(core);
  emit(core, "settings", { settings: getSettings(core) });
}

export function setLayoutOptions(
  core: DiagramCore,
  patch: Partial<LayoutOptions>,
): void {
  core.layoutOptions = { ...core.layoutOptions, ...patch };
  draw(core, !core.state.userZoomed);
  emit(core, "settings", { settings: getSettings(core) });
}

export function getSettings(core: DiagramCore): ViewSettings {
  return { ...core.settings };
}

/** Adopt the front matter display hints until the host or the reader changes one. */
export function applyDocMeta(core: DiagramCore): void {
  const meta = core.doc.meta;
  const patch: Partial<ViewSettings> = {};
  if (core.options.theme === undefined && !core.explicitSettings.has("theme")) {
    patch.theme = meta.theme || core.defaults.theme;
  }
  if (core.options.direction === undefined && !core.explicitSettings.has("direction")) {
    patch.direction = isDirection(meta.direction) ? meta.direction : core.defaults.direction;
  }
  if (core.options.edgeStyle === undefined && !core.explicitSettings.has("edgeStyle")) {
    patch.edgeStyle = isEdgeStyle(meta.edgeStyle) ? meta.edgeStyle : core.defaults.edgeStyle;
  }
  if (core.options.motion === undefined && !core.explicitSettings.has("motion")) {
    const motion = meta.motion;
    patch.motion =
      motion === "auto" || motion === "full" || motion === "reduced" || motion === "none"
        ? motion
        : core.defaults.motion;
  }
  if (core.options.locale === undefined && !core.explicitSettings.has("locale")) {
    patch.locale = meta.locale || core.defaults.locale;
  }
  if (core.options.brief === undefined && !core.explicitSettings.has("detail")) {
    const hint = meta.brief;
    patch.detail =
      hint === "true" || (hint === "auto" && isLargeTree(core.fullDoc))
        ? "brief"
        : hint === "false" || hint === "full"
          ? "full"
          : core.defaults.detail;
  }
  if (core.options.loopbacks === undefined && !core.explicitSettings.has("loopbacks")) {
    patch.loopbacks =
      meta.loopbacks === "full"
        ? "full"
        : meta.loopbacks === "auto"
          ? "auto"
          : core.defaults.loopbacks;
  }
  if (!Object.keys(patch).length) return;
  const localeChanged = patch.locale !== undefined && patch.locale !== core.settings.locale;
  core.settings = sanitize(core, { ...core.settings, ...patch });
  if (localeChanged) core.hooks.reloadMessages();
  core.settingsPanel.setValues(core.settings);
}

export function settingsKey(core: DiagramCore): string {
  if (core.options.settingsKey) return core.options.settingsKey;
  return `doc-${hashDoc(core.fullDoc)}`;
}

export function storageAvailable(core: DiagramCore): Storage | undefined {
  if (core.options.persist === false) return undefined;
  try {
    return windowOf(core).localStorage;
  } catch {
    return undefined;
  }
}

export function maybeLoadPersisted(core: DiagramCore): void {
  if (!core.settingsKey) core.settingsKey = settingsKey(core);
  if (core.loadedSettingsKey === core.settingsKey) return;
  core.loadedSettingsKey = core.settingsKey;
  const storage = storageAvailable(core);
  if (!storage) return;
  try {
    const raw = storage.getItem(`pq-gametrees:settings:${core.settingsKey}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<ViewSettings>;
    const next = sanitize(core, { ...core.settings, ...parsed });
    core.settings = next;
    for (const key of Object.keys(parsed) as (keyof ViewSettings)[]) {
      core.explicitSettings.add(key);
      if (key in NUMBER_TOKENS) {
        writeNumeric(core, key as NumberSetting, next[key as NumberSetting]);
      }
    }
    core.settingsPanel.setValues(core.settings);
  } catch {
    // A broken or unavailable storage entry never blocks the tree.
  }
}

export function persist(core: DiagramCore): void {
  const storage = storageAvailable(core);
  if (!storage) return;
  try {
    storage.setItem(`pq-gametrees:settings:${core.settingsKey}`, JSON.stringify(core.settings));
  } catch {
    // Private mode or a full quota is not an error for the diagram.
  }
}

export function clearPersisted(core: DiagramCore): void {
  const storage = storageAvailable(core);
  if (!storage) return;
  try {
    storage.removeItem(`pq-gametrees:settings:${core.settingsKey}`);
  } catch {
    // Ignore storage failures.
  }
}

