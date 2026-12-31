/**
 * The generic core: graph model, layout/render contracts, host/theme contract
 * and the preset seam. It never imports the parser, the game preset, the
 * rulebook adapter or the editor.
 */
import type { Shape } from "../model/types";
import type { DiagramPresetLike } from "../interact/controller";

export * from "../model/types";
export * from "../model/doc";
export * from "../layout";
export * from "../render";
export { Diagram } from "../interact/controller";
export type {
  DiagramOptions,
  DiagramChange,
  DiagramPresetLike,
  Mode,
  PresetDefaults,
  ToolbarButtonHandle,
  ToolbarButtonSpec,
} from "../interact/controller";
export { VERSION } from "../core/version";
export { check, describe, newWork } from "../core/describe";
export type { WorkInfo, Problem } from "../core/describe";
export {
  fallbackLocale,
  formatDiagnostic,
  formatMessage,
  getMessages,
  isMessagesLoaded,
  loadMessages,
  localeInfo,
  localeName,
  LOCALES,
  matchLocale,
  mergeMessages,
  messages,
  preferLocale,
  registerMessages,
  resolveLocale,
  translate,
} from "../i18n";
export type { Messages, LocaleInfo } from "../i18n";

export interface Preset extends DiagramPresetLike {
  /** Shape per kind. A kind that is not listed uses "rounded". */
  kinds?: Record<string, { shape: Shape }>;
}
