import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

export const ruletree = schema(
  "ruletree",
  ".ruletree",
  { ...keys("text", "start direction format indent complexity tags slug", "The * of the tree") },
  { "*": part("tree", OPEN, { many: true }) },
);
