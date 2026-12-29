import { keys } from "../../questions/keys.ts";
import { part, schema } from "../common.ts";

export const bingo = schema(
  "bingo",
  ".bingo",
  {
    ...keys("text", "size", "The size of a card, such as 5x5"),
    ...keys("yesno", "free-middle", "Whether the middle square is free"),
    ...keys("number", "cards", "How many cards to make"),
  },
  { calls: part("lines") },
);

export const wordpuzzle = schema(
  "wordpuzzle",
  ".wordpuzzle",
  { ...keys("text", "type size", "The * of the puzzle") },
  { words: part("lines") },
);
