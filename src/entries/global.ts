import "./auto";
import * as core from "./index";
import { mountAll } from "./auto";
import { RulesAidElement, defineRulesAidElement } from "../element/rules-aid";

export * from "./index";
export { mountAll } from "./auto";
export { RulesAidElement, defineRulesAidElement } from "../element/rules-aid";

const api = { ...core, mountAll, RulesAidElement, defineRulesAidElement };
const shared = globalThis as typeof globalThis & { PQ_RULES_AID?: typeof api };
shared.PQ_RULES_AID = api;
