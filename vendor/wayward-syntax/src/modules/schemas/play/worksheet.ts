import { keys, QUESTION_KEYS } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";
import { question } from "./quiz.ts";

export const worksheet = schema(
  "worksheet",
  ".worksheet",
  {
    ...QUESTION_KEYS,
    ...keys("number", "columns", "Columns on the page"),
    ...keys("text", "layout duration material", "The * of the sheet"),
  },
  {
    "*": part("items", { ...QUESTION_KEYS, ...OPEN, type: { is: "text", help: "The exercise type", forAll: true } }, question),
  },
);
