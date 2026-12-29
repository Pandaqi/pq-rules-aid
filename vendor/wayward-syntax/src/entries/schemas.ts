import type { Schema } from "../core/types.ts";
import { lore } from "../modules/schemas/make/lore.ts";
import { cover, printconfig } from "../modules/schemas/make/print.ts";
import { mix, song, tune } from "../modules/schemas/make/sound.ts";
import { font, markdown, material, voice, wordlist } from "../modules/schemas/make/text.ts";
import { themeSchema } from "../modules/theme/schema.ts";
import { escape } from "../modules/schemas/play/escape.ts";
import { gamebuddy } from "../modules/schemas/play/gamebuddy.ts";
import { puzzle } from "../modules/schemas/play/puzzle.ts";
import { quiz } from "../modules/schemas/play/quiz.ts";
import { ruletree } from "../modules/schemas/play/ruletree.ts";
import { widm } from "../modules/schemas/play/widm.ts";
import { bingo, wordpuzzle } from "../modules/schemas/play/words.ts";
import { worksheet } from "../modules/schemas/play/worksheet.ts";

export const schemas: Schema[] = [
  quiz, escape, worksheet, puzzle, bingo, wordpuzzle, gamebuddy, widm, ruletree,
  printconfig, cover, themeSchema(), lore, material, voice, font, tune, song, mix, markdown, wordlist,
];

export const schemaFor = (path: string): Schema | undefined =>
  schemas.find((s) => s.extensions.some((extension) => path.toLowerCase().endsWith(extension)));
