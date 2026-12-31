/**
 * Public rules-aid entry point. The core is in `./core` and has no parser.
 */
export * from "./core";
export { parse, stringify, stringifyChecked } from "../parser";
export type { ParseOptions, StringifyOptions, StringifyCheckedResult } from "../parser";
export { mount } from "../ui/mount";
export type { Mounted, MountRequest, SiteSettings } from "../ui/mount";
export { RulesAid, rulesAidPreset } from "../ui/tree";
export { themeReady } from "../theme/wear";
export type { PlayTheme, TreeTheme } from "../theme/wear";
export type { RulesAidOptions } from "../ui/tree";

// The one side effect of this entry: a page can use <pq-rules-aid> after importing it.
import { defineRulesAidElement } from "../ui/rules-aid";
export { RulesAidElement, defineRulesAidElement } from "../ui/rules-aid";
defineRulesAidElement();
