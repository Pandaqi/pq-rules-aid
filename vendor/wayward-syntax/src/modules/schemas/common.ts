import type { Keys, Part, Schema } from "../../core/types.ts";
import { keys } from "../../core/keys.ts";

export const HEAD: Keys = {
  ...keys("text", "id maker summary grade age seed theme ai series", "The * of the work"),
  ...keys("text", "players", "How many people play, such as 2..5"),
  ...keys("number", "minutes", "How long it takes"),
  language: { is: "text", help: "Language code, such as en or nl", words: { nl: "taal" } },
  topics: { is: "list", help: "Topics from the shared list" },
  source: { is: "list", help: "Where it comes from" },
  include: { is: "list", help: "Files to pull in" },
  translates: { is: "ref", help: "The file this one holds only the words of" },
};

export const OPEN: Keys = { "*": { is: "auto", help: "" } };

export const part = (holds: Part["holds"], own: Keys = {}, more: Partial<Part> = {}): Part => ({
  holds,
  keys: own,
  ...more,
});

export const schema = (
  tool: string,
  extensions: string,
  head: Keys,
  parts: Schema["parts"],
  body?: Schema["body"],
): Schema => ({ tool, extensions: extensions.split(" "), head: { ...HEAD, ...head }, parts, body });
