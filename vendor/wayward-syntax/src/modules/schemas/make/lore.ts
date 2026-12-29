import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const PLACE = keys("text", "when where pov", "* of what happens");

const SECRET = keys("yesno", "secret", "Whether no published story tells this yet");

const EVENT = {
  ...PLACE,
  ...SECRET,
  ...keys("number", "weight", "How big the event is, 1 to 3"),
  ...keys("pairs", "who born adopts gets loses gives learns moves starts ends changes same", "Who * what"),
  ...keys("list", "dies marries parts founds destroys refers", "Who or what *"),
  ...keys("text", "line", "The first words of the sentence that proves it"),
  ...keys("text", "allow", "Why this may contradict the rest, such as a ghost"),
};

const event = part("prose", EVENT);

const happenings = (many = true) => part("items", EVENT, { many, kinds: { event } });

const thing = part("settings", OPEN, { many: true });

export const lore = schema(
  "lore",
  ".lore",
  {
    ...EVENT,
    ...keys("text", "calendar status story", "The * of the file"),
    ...keys("list", "people places items groups", "Names of * in this world"),
    ...keys("list", "cast", "Folders with pages about people, places and things"),
  },
  {
    chapter: happenings(),
    event: part("prose", EVENT, { many: true }),
    calendar: part("settings", keys("number", "zero year-length", "The * of the calendar"), { many: true }),
    person: thing,
    place: thing,
    group: thing,
    item: thing,
    "*": happenings(),
  },
);
