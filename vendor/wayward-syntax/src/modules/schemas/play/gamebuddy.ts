import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const tool = part("settings", { ...OPEN, ...keys("duration", "duration", "How long it runs") }, { many: true });
const TOOLS = "timer dice coin pick score lives counters turns reveal decks variant".split(" ");

export const gamebuddy = schema(
  "gamebuddy",
  ".gamebuddy",
  { ...keys("text", "tags icon license format author", "The * of the template") },
  {
    ...Object.fromEntries(TOOLS.map((name) => [name, tool])),
    players: part("lines"),
    setup: part("lines"),
    rules: part("prose"),
    notes: part("prose"),
    script: part("lines", {}, { many: true }),
    turn: part("tree", { include: { is: "list", help: "A rules aid to show" } }),
  },
);
