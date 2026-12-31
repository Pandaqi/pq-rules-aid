import type { Key, Node } from "../../../core/types.ts";
import { checkQuestion, expandShort } from "../../questions/check.ts";
import { keys, QUESTION_KEYS } from "../../questions/keys.ts";
import { part, schema } from "../common.ts";

const asks = (node: Node) => node.settings.some((s) => s.key === "lock" && s.value === "question");

const BUILT_IN = ["puzzle", "evidence", "start", "end", "handout", "note"];

/** A table of your own, such as `kind => data`, names its rows itself. */
const ownRows = (node: Node) => {
  const kind = node.settings.find((s) => s.key === "kind")?.value.trim().toLowerCase();
  return !!kind && (kind === "data" || !BUILT_IN.includes(kind));
};

const group = (help: string): Key => ({ is: "auto", help });

const LOCK = {
  ...QUESTION_KEYS,
  answers: { ...QUESTION_KEYS.answers!, help: "What opens the lock: parts with |, another whole answer on a new line" },
  media: { is: "list", help: "Files to show or play", forAll: true } as Key,
  category: { is: "list", help: "Topic tags" } as Key,
  ...keys("text", "kind name lock icon print unlocked-by restrictions image separator content solution", "The * of the lock or clue"),
  ...keys("text", "stage-type stage-label group print-notes layout sequence background input-conversion", "The * of the lock or clue"),
  ...keys("text", "label help fallback submit-label placeholder input-mode capitalize autocomplete charset mode rows", "The * of the lock"),
  ...keys("text", "cells color canvas brush show-reference show-preview seed grouped-by ring-symbols start end manual", "The * of the lock"),
  ...keys("text", "accusation accusation-mode victim cast people evidence locations claims timeline timelines", "The * of the case"),
  ...keys("text", "role pronouns motive plugin stage-enter alibi secret public cost-attempt cost-hint portrait portrait-image who at map map-label map-x map-y", "The * of the record"),
  ...keys("text", "pin address parent found-at points-to verified-by scene item code content-warning", "The * of the record"),
  ...keys("list", "tags also-accept background-images hint-cost rewards penalties unlocks unlock emit requires class script", "The * of the lock or clue"),
  ...keys("list", "on-unlock on-reveal on-solve on-fail on-correct on-wrong on-stage on-search stage-add stage-replace", "The * effects"),
  ...keys("list", "options labels regions items segments symbols faces categories left right suspects", "The * of the lock"),
  ...keys("list", "weapons motives fields cell-content contradicts questions replies collect", "The * of the lock or record"),
  ...keys("number", "stage difficulty timer-kill timer-unlock dials fixed-length", "The *, as a number"),
  ...keys("number", "min-length max-length min max tolerance columns sliders step slots width height threshold", "The *, as a number"),
  ...keys("number", "target-rotation rings answer-ring length", "The *, as a number"),
  ...keys("yesno", "optional hidden locked solved failed print-background searchable", "Whether * applies"),
  ...keys("yesno", "autofocus disabled keyboard resizable pad allow-negative allow-decimal numpad case-sensitive mask", "Whether * applies"),
  ...keys("yesno", "auto-advance wrap show-values show-media show-value allow-unused allow-diagonal show-coordinates", "Whether * applies"),
  ...keys("yesno", "free-path list-mode visual-only show-labels highlight undo rotate shuffle snap show-marks", "Whether * applies"),
  ...keys("yesno", "show-progress reset-on-error", "Whether * applies"),
  "undo-label": group("The words on the undo button"),
};

export const escape = schema(
  "escape",
  ".escape",
  {
    ...keys("text", "name base-language edition tiers editions icon description start end", "The * of the room"),
    ...keys("text", "input-flexibility fit direction print-type print-paper media-folder soundtrack", "The * of the room"),
    ...keys("text", "multiplayer player-feedback flourish script-mode failure-policy answer-type", "The * of the room"),
    ...keys("text", "content-warning", "The * of the room"),
    ...keys("list", "answer-normalize feedback-tags arena-scoring arena-milestones toolbar targets", "The * of the room"),
    ...keys("list", "script emit-complete", "The * of the room"),
    ...keys("number", "max-input-attempts auto-save-delay arena-max-teams soundtrack-volume multiplayer-max", "The *, as a number"),
    ...keys("duration", "timer.duration", "The time for the room"),
    ...keys("yesno", "timer.countdown timer.hidden timer.dynamic forbid-stages no-auto-save print-background", "Whether * applies"),
    ...keys("yesno", "reduced-motion debug debug-show-answers theme-disabled allow-scripts no-file-upload", "Whether * applies"),
    ...keys("yesno", "hide-feedback hide-updates no-leave-protection no-input-saving hide-fast-unlock hide-qr", "Whether * applies"),
    ...keys("yesno", "hide-fast-unlock-on-unsolved hide-persistent-progress disable-enter-submit autoplay", "Whether * applies"),
    ...keys("yesno", "allow-multiple-answers print-allow-breaks", "Whether * applies"),
    timer: group("The clocks of the room, such as timer.duration"),
    currency: group("Things the players earn and spend, such as currency.coins.start"),
    tier: group("A difficulty level, such as tier.easy.label"),
    "ui-translation": group("Another word for a button, such as ui-translation.nl.settings.title"),
  },
  {
    "*": part("items", LOCK, {
      open: ownRows,
      check: (node, chain) => (asks(node) ? checkQuestion(node, chain) : []),
      expand: (node) => (asks(node) ? expandShort(node) : []),
    }),
  },
);
