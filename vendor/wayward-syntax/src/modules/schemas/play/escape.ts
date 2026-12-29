import type { Node } from "../../../core/types.ts";
import { checkQuestion, expandShort } from "../../questions/check.ts";
import { keys, QUESTION_KEYS } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const asks = (node: Node) => node.settings.some((s) => s.key === "lock" && s.value === "question");

const LOCK = {
  ...QUESTION_KEYS,
  answers: { ...QUESTION_KEYS.answers!, also: ["answer"] },
  ...keys("text", "kind icon lock print unlocked-by restrictions image separator", "The * of the lock or clue"),
  ...keys("list", "hint-cost rewards unlocks options labels regions items segments symbols", "The * of the lock"),
  ...keys("number", "dials fixed-length sliders min max tolerance slots rings", "The *, as a number"),
  ...keys("yesno", "optional visual-only", "Whether * applies"),
};

export const escape = schema(
  "escape",
  ".escape",
  {
    ...keys("duration", "timer.duration", "The time for the room"),
    ...keys("yesno", "timer.countdown print-allow-breaks", "Whether * applies"),
    ...keys("list", "targets toolbar feedback-tags", "The * of the room"),
    ...keys("number", "max-input-attempts soundtrack-volume", "The *, as a number"),
    ...keys("text", "failure-policy flourish print-type player-feedback", "The * of the room"),
    currency: { ...OPEN["*"]!, help: "Things the players earn and spend" },
  },
  {
    "*": part("items", LOCK, {
      check: (node, chain) => (asks(node) ? checkQuestion(node, chain) : []),
      expand: (node) => (asks(node) ? expandShort(node) : []),
    }),
  },
);
