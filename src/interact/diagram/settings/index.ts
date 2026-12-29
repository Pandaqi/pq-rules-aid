import { isDirection, isEdgeStyle } from "../../../model/types";
import { wear } from "../../../theme/wear";
import { getStart } from "../../../model/doc";
import { isLargeTree } from "../../../model/brief";
import type { ViewSettings } from "../../types";
import type { PlayTheme } from "../../../theme/wear";
import {
  applyHostLanguage,
  clamp,
  hashDoc,
  localeFor,
  NUMBER_TOKENS,
  resolveMotion,
  resolveTheme,
  windowOf,
  type DiagramCore,
  type NumberSetting,
} from "../core";

export function sanitize(core: DiagramCore, settings: ViewSettings): ViewSettings {
  const direction = isDirection(settings.direction) ? settings.direction : "down";
  const edgeStyle = isEdgeStyle(settings.edgeStyle) ? settings.edgeStyle : "curve";
  const motion: ViewSettings["motion"] =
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
    detail: settings.detail === "brief" || settings.detail === "medium" ? settings.detail : "full",
    loopbacks: settings.loopbacks === "full" ? "full" : "auto",
    voice: settings.voice === true,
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
  core.toolbar?.setVoice(core.settings.voice);
  core.voice?.setLocale(core.settings.locale);
  core.voice?.setEnabled(core.settings.voice);
  core.element.setAttribute("data-voice", String(core.settings.voice));
  applyHostLanguage(core);
  wearTheme(core);
}

function wearTheme(core: DiagramCore): void {
  const { theme, src } = core.options as { theme?: unknown; src?: string };
  const name = resolveTheme(core.settings.theme);
  const chosen = theme !== undefined || !!core.doc.meta.theme || core.explicitSettings.has("theme");
  const given = typeof theme === "object" && name === "neutral" ? (theme as PlayTheme) : undefined;
  wear(core.element, { name, chosen, given, src }, () => core.hooks.redraw());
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

export function getSettings(core: DiagramCore): ViewSettings {
  return { ...core.settings };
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
    const raw = storage.getItem(`pq-rules-aid:settings:${core.settingsKey}`);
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
    storage.setItem(`pq-rules-aid:settings:${core.settingsKey}`, JSON.stringify(core.settings));
  } catch {
    // Private mode or a full quota is not an error for the diagram.
  }
}

export function clearPersisted(core: DiagramCore): void {
  const storage = storageAvailable(core);
  if (!storage) return;
  try {
    storage.removeItem(`pq-rules-aid:settings:${core.settingsKey}`);
  } catch {
    // Ignore storage failures.
  }
}

