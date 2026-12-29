import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const block = part("settings", OPEN);
const many = part("settings", OPEN, { many: true });

export const puzzle = schema(
  "puzzle",
  ".puzzle",
  { ...keys("text", "syntax-version storage", "The * of the definition") },
  {
    grid: block,
    layout: block,
    generator: block,
    solver: block,
    display: block,
    localization: block,
    state: many,
    element: many,
    move: many,
    clue: many,
    theorem: many,
  },
);
