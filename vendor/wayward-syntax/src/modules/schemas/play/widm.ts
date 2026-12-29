import type { Kind, Keys } from "../../../core/types.ts";
import { checkQuestion, expandShort } from "../../questions/check.ts";
import { QUESTION_KEYS } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const dutch = (table: string): Keys =>
  Object.fromEntries(
    table.split(", ").map((row) => {
      const [name = "", nl = "", is = "text"] = row.split(" ");
      return [name, { is: is as Kind, help: `The ${name} (${nl})`, words: { nl } }];
    }),
  );

const lock = part("prose", dutch("text tekst, code code, attempts pogingen number"));
const ask = part("prose", { ...QUESTION_KEYS, ...OPEN }, { check: checkQuestion, expand: expandShort });

const tools = {
  timer: part("prose", dutch("duration duur duration, countdown aftellen yesno, warning waarschuwing duration, alarm alarm yesno, interactive interactief")),
  code: part("prose", dutch("order volgorde list"), { words: { nl: "code" }, inside: part("prose", {}, { kinds: { lock: { ...lock, words: { nl: "slot" } } } }) }),
  test: part("prose", dutch("name naam, mode modus, points punten number"), { inside: ask }),
  screens: part("prose", OPEN, { words: { nl: "schermen" } }),
  radio: part("prose", OPEN, { words: { nl: "portofoon" } }),
  headquarters: part("prose", OPEN, { words: { nl: "hoofdkwartier" } }),
  mole: part("prose", OPEN, { words: { nl: "mol" } }),
  host: part("prose", OPEN, { words: { nl: "spelleider" } }),
};

export const widm = schema(
  "widm",
  ".widm",
  dutch("duration duur duration, player-count aantal-spelers number, mole mol, version versie number, host spelleider, description beschrijving, updated bijgewerkt date, digital-tools digitale-tools yesno"),
  {
    players: part("items", dutch("color kleur, team team, code code"), { words: { nl: "spelers" } }),
    challenge: part("items", dutch("intro intro, pot pot number"), { many: true, words: { nl: "opdracht" }, kinds: tools }),
  },
);
