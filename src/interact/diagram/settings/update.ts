import { briefDoc } from "../../../model/brief";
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
    closePanels(core);
    core.search.setDoc(core.doc);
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
