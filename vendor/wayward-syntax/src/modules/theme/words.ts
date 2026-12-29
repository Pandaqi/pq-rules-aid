import type { ThingName } from "./types.ts";

const list = (words: string) => words.split(" ");

export const THINGS = list("title panel button choice field picture tip label bar line") as ThingName[];
export const ICONS = list("right wrong hint time next back lock open settings sound play pause points print");
export const SOUNDS = list("start click right wrong open tick finish music music-volume");
