import { checkQuestion, expandShort } from "../../questions/check.ts";
import { keys, QUESTION_KEYS } from "../../questions/keys.ts";
import type { Keys, Node } from "../../../core/types.ts";
import { OPEN, part, schema } from "../common.ts";

// Every exercise type names its own settings, so only the words all sheets share are checked.
const SHARED: Keys = {
  type: { is: "text", help: "The exercise type", forAll: true },
  ...Object.fromEntries(
    ["grade", "mode", "points", "answers", "correct", "answer", "wrong", "hint", "explain"].map((name) => [name, QUESTION_KEYS[name]!]),
  ),
};

// Only a question the teacher wrote out is checked as one; generated exercises have no answers.
const written = {
  check: (node: Node, chain: Node[]) => (node.settings.some((s) => s.key === "answers") ? checkQuestion(node, chain) : []),
  expand: expandShort,
};

export const worksheet = schema(
  "worksheet",
  ".worksheet",
  {
    ...SHARED,
    ...keys("number", "columns", "Columns on the page"),
    ...keys("text", "layout duration material", "The * of the sheet"),
  },
  { "*": part("items", { ...SHARED, ...OPEN }, written) },
);
