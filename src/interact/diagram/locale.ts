import { nodeById } from "../../model/doc";
import { normalizeLocale } from "../../i18n/direction";
import { LOCALES } from "../../i18n/registry";
import type { Messages } from "../../i18n/types";
import {
  getMessages,
  isMessagesLoaded,
  loadMessages as loadLocaleTable,
  mergeMessages,
  preferLocale,
} from "../../i18n/translate";
import { applySettingsAttributes, persist } from "./settings";
import {
  customTableFor,
  emit,
  localeFor,
  t,
  updateHostLabel,
  windowOf,
  type DiagramCore,
} from "./core";
import {
  renderDiagnostics,
  syncEmptyText,
  syncOutline,
  updateSvgA11y,
} from "./chrome";
import { renderState } from "./present";
import { openDetail } from "./selection";
import { renderWalk } from "./walk";

/** The locale from the host, the document, the page, or the browser. */
export function preferredLocale(core: DiagramCore): string {
  const explicit =
    core.options.locale ??
    core.doc.meta.locale ??
    core.hostLang ??
    core.document.documentElement?.lang ??
    core.preset?.defaults?.locale;
  if (explicit) return localeFor(core, explicit);
  const navigator = windowOf(core).navigator;
  return preferLocale([...(navigator?.languages ?? []), navigator?.language]);
}

export function localeReady(core: DiagramCore, code: string): boolean {
  return isMessagesLoaded(code) || customTableFor(core, code);
}

export function localeOptions(core: DiagramCore): string[] {
  const values = new Set<string>([
    ...LOCALES,
    ...(core.options.locales ?? []),
    core.settings.locale,
  ]);
  return [...values];
}

export function mergeCustomMessages(core: DiagramCore, patch: Partial<Messages>): void {
  const current = core.customMessages ?? {};
  core.customMessages = {
    ...current,
    ...patch,
    codes: { ...current.codes, ...patch.codes },
    strings: { ...current.strings, ...patch.strings },
    ui: { ...getMessages(core.settings.locale).ui, ...current.ui, ...patch.ui },
  };
}

export function setLocale(
  core: DiagramCore,
  locale: string,
  messages?: Partial<Messages>,
): void {
  if (messages) mergeCustomMessages(core, messages);
  core.explicitSettings.add("locale");
  core.settings.locale = localeFor(core, locale);
  reloadMessages(core);
  core.hooks.onLocaleChange(core.settings.locale);
  core.settingsPanel.setValues(core.settings);
  persist(core);
  emit(core, "settings", { settings: { ...core.settings } });
}

export function setMessages(core: DiagramCore, messages: Partial<Messages>): void {
  mergeCustomMessages(core, messages);
  reloadMessages(core);
}

export function reloadMessages(core: DiagramCore): void {
  const requested = localeFor(core, core.settings.locale);
  core.requestedLocale = requested;
  const loaded = localeReady(core, requested);
  if (!loaded) void loadLocaleMessages(core, requested);
  // Keep the previous table on screen while the next one loads. On the very
  // first load there is no table, so the empty state waits for its text.
  const table = loaded ? getMessages(requested) : core.messages;
  const merged = mergeMessages(table, core.customMessages);
  core.messages = { ...merged, locale: requested };
  core.settings.locale = requested;
  const pending = !loaded && Object.keys(table.strings).length === 0;
  core.element.toggleAttribute("data-i18n-pending", pending);
  applySettingsAttributes(core);
  updateHostLabel(core);
  refreshChrome(core);
  emit(core, "messages", { messages: core.messages });
}

/** Relabel every piece of chrome after a table arrives or the host changes one. */
function refreshChrome(core: DiagramCore): void {
  core.toolbar?.setMessages(core.messages);
  core.settingsPanel.setMessages(core.messages);
  core.settingsPanel.setValues(core.settings);
  core.detail.setMessages(core.messages);
  core.walkBar.setMessages(core.messages);
  core.live.setAttribute("aria-label", t(core, "a11y.live"));
  syncOutline(core);
  syncEmptyText(core);
  renderDiagnostics(core);
  updateSvgA11y(core);
  if (core.detail.isOpen && core.detail.nodeId) {
    const node = nodeById(core.doc, core.detail.nodeId);
    if (node) openDetail(core, node, core.detailPinned);
  }
  if (core.state.mode === "walk") renderWalk(core);
  renderState(core);
}

/** Load one lazy table, then refresh the chrome if it is still wanted. */
export async function loadLocaleMessages(core: DiagramCore, locale: string): Promise<void> {
  const token = ++core.messagesToken;
  await loadLocaleTable(locale);
  if (token !== core.messagesToken) return;
  if (normalizeLocale(core.settings.locale) !== normalizeLocale(locale)) return;
  // A code-only build has no loader yet. Wait for a language script to call
  // registerMessages; retrying here would spin forever on an empty table.
  if (!localeReady(core, locale)) return;
  // This updates the chrome and the accessible names, but it keeps the SVG
  // and its current selection, zoom and inspected edge in place.
  reloadMessages(core);
}
