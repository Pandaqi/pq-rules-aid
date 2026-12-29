import { keys } from "../../core/keys.ts";
import type { Keys } from "../../core/types.ts";

export { keys };

export const TYPES = [
  "open", "choice", "multiple", "list", "sort", "rank", "match", "cloze", "matrix",
  "classification", "parts", "range", "estimate", "diagram", "hotspot", "odd-one-out",
  "section", "start", "end", "custom",
];

export const QUESTION_KEYS: Keys = {
  type: { is: "choice", help: "What kind of question this is", choices: TYPES, forAll: true },
  answers: { is: "rows", help: "What the player sees or what is accepted", words: { nl: "antwoorden" } },
  correct: { is: "list", help: "Which answers count, or how they belong together", words: { nl: "goed" } },
  answer: { is: "list", help: "Short form: a right answer" },
  wrong: { is: "list", help: "Short form: the wrong options" },
  hint: { is: "list", help: "Shown one at a time", also: ["hints"] },
  explain: { is: "text", help: "Shown after the answer", also: ["explanation"] },
  note: { is: "list", help: "Only for the host or teacher", also: ["notes"] },
  points: { is: "number", help: "What a right answer is worth", also: ["score"], forAll: true },
  timer: { is: "duration", help: "Time limit", also: ["time"], forAll: true },
  media: { is: "list", help: "Files to show or play", also: ["image", "audio", "video"], forAll: true },
  grade: { is: "text", help: "School grade", forAll: true },
  mode: { is: "text", help: "Teach, play or test", forAll: true },
  source: { is: "list", help: "Where the answer comes from", also: ["sources"] },
  category: { is: "list", help: "Topic tags", also: ["categories", "tags"] },
  ...keys("list", "feedback suggest also-accept reject rows buckets targets steps author comment", "The * of the question"),
  ...keys("list", "place-before place-after class print buttons credits", "The * of the question"),
  ...keys("rows", "parts variants", "One of the * per line"),
  ...keys("number", "range hit-radius fuzzy-distance play-limit pool place-at", "The *, as a number"),
  ...keys("yesno", "negate multiple wager buzzer sync-all hidden-at-play hidden-at-export format-text", "Whether * applies"),
  ...keys("duration", "round-timer", "One clock for the whole round"),
  ...keys("text", "id unit slider difficulty when unlock continue scoring grading lock intro", "The * of the question"),
  ...keys("text", "answers-order media-order step-transition transition reveal layout background", "The * of the question"),
  ...keys("text", "mood variant direction height script print-fallback secret translation section", "The * of the question"),
  ...keys("text", "description alt language", "The * of the question"),
};
