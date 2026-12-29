import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

export const printconfig = { ...schema("printconfig", ".printconfig", {}, { chapters: part("lines") }), head: OPEN };

const side = part("items", { ...OPEN, ...keys("color", "color", "The colour of the text") });

export const cover = {
  ...schema("cover", ".coverconfig .wrapconfig .storeconfig", {}, { front: side, spine: side, back: side }),
  head: OPEN,
};
