/**
 * The generic core: graph model, layout/render contracts, host/theme contract
 * and the preset seam. It never imports the parser, the game preset, the
 * rulebook adapter or the editor.
 */
import type { Arrow, Direction, EdgeStyle, Shape } from "./model/types";
import type { DiagramPresetLike } from "./interact/controller";

export * from "./model/types";
export * from "./model/doc";
export * from "./layout";
export * from "./render";
export { Diagram } from "./interact/controller";
export type { DiagramOptions, DiagramChange } from "./interact/controller";
export type { DiagramPresetLike } from "./interact/controller";
export { VERSION } from "./version";
export { en, getMessages, messages, formatMessage } from "./i18n";
export type { Messages } from "./i18n";

export interface Preset extends DiagramPresetLike {
  defaults: { theme: string; direction: Direction; edgeStyle: EdgeStyle; arrow: Arrow };
  /** Shape per kind. A kind that is not listed uses "rounded". */
  kinds: Record<string, { shape: Shape }>;
  shapeFor(kind: string): Shape;
}
