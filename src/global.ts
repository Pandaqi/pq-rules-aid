import * as api from "./index";

export * from "./index";

const shared = globalThis as typeof globalThis & { PQ_GAMETREES?: typeof api };
shared.PQ_GAMETREES = api;
