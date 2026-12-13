import "./auto";
import * as core from "./index";
import { mountAll } from "./auto";
import { GameTreeElement, defineGameTreeElement } from "../element/game-tree";

export * from "./index";
export { mountAll } from "./auto";
export { GameTreeElement, defineGameTreeElement } from "../element/game-tree";

const api = { ...core, mountAll, GameTreeElement, defineGameTreeElement };
const shared = globalThis as typeof globalThis & { PQ_GAMETREES?: typeof api };
shared.PQ_GAMETREES = api;
