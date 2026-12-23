import { applyLevel, changeLevel } from "./levels";
import { normalizeLocale } from "../../../i18n/direction";
import type { LayoutOptions } from "../../../layout/contract";
import type { ViewSettings } from "../../types";
import {
  closePanels,
  emit,
  NUMBER_TOKENS,
  type DiagramCore,
  type NumberSetting,
} from "../core";
import { draw } from "../present";
import { renderWalk } from "../walk";
import { centerOn } from "../viewport";
import {
  applyDocMeta,
  applySettingsAttributes,
  clearPersisted,
  getSettings,
  persist,
  sanitize,
  writeNumeric,
} from "./index";

export function setSettings(core: DiagramCore, patch: Partial<ViewSettings>): void {
  for (const key of Object.keys(patch) as (keyof ViewSettings)[]) {
    core.explicitSettings.add(key);
  }
  const next = sanitize(core, { ...core.settings, ...patch });
  const localeChanged = next.locale !== core.settings.locale;
  const directionChanged = next.direction !== core.settings.direction;
  const detailChanged = next.detail !== core.settings.detail;
  core.settings = next;
  if (detailChanged) changeLevel(core);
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
  // A walk that survived a level change may have new choices.
  if (detailChanged && core.state.walk) {
    renderWalk(core);
    centerOn(core, core.state.walk.current);
  }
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
  core.expanded.clear();
  applyLevel(core);
  applySettingsAttributes(core);
  core.hooks.reloadMessages();
  if (normalizeLocale(previousLocale) !== normalizeLocale(core.settings.locale)) {
    core.hooks.onLocaleChange(core.settings.locale);
  }
  core.settingsPanel.setValues(core.settings);
  closePanels(core);
  core.search.setDoc(core.doc);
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
