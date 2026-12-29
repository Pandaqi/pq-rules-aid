import { checkQuestion, expandShort } from "../../questions/check.ts";
import { keys, QUESTION_KEYS } from "../../questions/keys.ts";
import { part, schema } from "../common.ts";

export const question = { check: checkQuestion, expand: expandShort };

const HEAD = {
  ...QUESTION_KEYS,
  ...keys("yesno", "shuffle-questions shuffle-rounds shuffle-media streaks celebration restricted show-sources", "Whether * is on"),
  ...keys("yesno", "skip-those-rounds hide-author hide-category balance-difficulty allow-reveal dictation timer-sound", "Whether * is on"),
  ...keys("yesno", "round-screens secret-theme-questions hide-secret-theme-message same-in-all-languages plain-text", "Whether * is on"),
  ...keys("yesno", "hide-errors unstyled hide-settings no-themes theme-upload check-contrast print-answer-lines", "Whether * is on"),
  ...keys("yesno", "print-type-hints safe-mode mouse no-keyboard no-controls no-touch change-hotkeys metadata-icons", "Whether * is on"),
  ...keys("yesno", "question-type-hints allow-no-idea ask-confidence question-numbers allow-input code-highlight", "Whether * is on"),
  ...keys("yesno", "allow-scripts hide-quiz-timer hide-question-timer time-round-screens autoplay embed-web-media", "Whether * is on"),
  ...keys("number", "default-points min-points max-points negative-marking min-answers max-answers created", "The *"),
  ...keys("duration", "default-timer quiz-time", "The *"),
  ...keys("list", "lifelines teams only only-rounds skip allowed-types hotkeys link-prefixes media-formats", "The *"),
  ...keys("list", "default-steps languages question-files possible-authors possible-categories", "The *"),
  ...keys("text", "banner-image icon media-address default-author default-category group-by scoring-preset", "The *"),
  ...keys("text", "reveal-mode policy color-mode default-layout timer-strategy answer-labels media-folder", "The *"),
  ...keys("text", "theme-folder question-folder hide-points settings-button default-step-transition", "The *"),
  ...keys("text", "default-language author version license homepage image date", "The *"),
};

const ITEM = {
  ...QUESTION_KEYS,
  ...keys("list", "question include", "More of the *"),
  ...keys("list", "scale", "The * of a matrix"),
};

export const quiz = schema("quiz", ".quiz .trivia", HEAD, { "*": part("items", ITEM, question) });
