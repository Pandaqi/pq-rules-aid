import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

export const material = schema("material", ".material", { ...keys("list", "page.size", "The paper sizes") }, {
  setting: part("settings", OPEN, { many: true }),
  cards: part("lines", {}, { many: true }),
  texts: part("lines"),
});

export const voice = schema("voice", ".voice", {}, {
  sentences: part("settings", keys("text", "length", "Words in a sentence, such as 9..16")),
  use: part("lines"),
  avoid: part("lines"),
});

export const font = schema(
  "font",
  ".font",
  { ...keys("number", "x-height", "Height of small letters"), ...keys("text", "ending", "Shape of stroke ends") },
  {},
);

export const markdown = schema("markdown", ".md", OPEN, {}, "prose");

export const wordlist = schema("wordlist", ".txt", {}, {}, "lines");
