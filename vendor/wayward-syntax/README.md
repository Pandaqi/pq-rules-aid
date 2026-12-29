# Wayward Syntax

One plain-text grammar for every tool: quizzes, escape rooms, worksheets, puzzles, game files, themes and lore. No dependencies, no browser.

```ts
import { parse, toData, write } from "@thewaywardmelody/wayward-syntax";
import { schemaFor } from "@thewaywardmelody/wayward-syntax/schemas";

const schema = schemaFor("easter.quiz")!;
const { tree, problems } = parse(text, schema);
toData(tree, schema);
write(tree, schema);
```

| Also exported | Does |
|---|---|
| `fromData` | Plain data back to a tree |
| `questions` | The questions of a file, short form and inheritance applied |
| `translate`, `compare` | Words-only translations, and drift between full copies |
| `reference`, `jsonSchema` | Generated from a schema |
| `refs`, `fences` | Included files and blocks of other tools |

## Themes

```ts
import { resolveTheme, toCss } from "@thewaywardmelody/wayward-syntax/theme";

const theme = resolveTheme([baseText, themeText], { look, display: "dark", mood: "night", folders: ["../base", "."] });
toCss(theme, (path) => `/themes/forest/${path}`);
```

`theme` is plain data with every shared colour, font, shape and look filled in, plus `problems`. `theme.look.choice` (and the other nine things) can be drawn without CSS; `dress(theme, "choice", colour)` gives the same look in another colour. `checkCss(text)` checks that shared CSS stays with the ten things. The design: [themes](../plan/specs/syntax/themes.md). Two opposite themes on a map and a tune: `bun examples/themes/build.ts` writes `examples/themes/preview.html`.

`/theme/load` reads a theme with all it extends (`readTheme`, `loadTheme`) and puts it on one element (`wearOn`); the tool gives the reader and the CSS.

## The editor

```ts
import { mountEditor } from "@thewaywardmelody/wayward-syntax/editor";

const editor = mountEditor(element, { schema, text, preview, storageKey, check });
```

Text with colours and problems, a form made from the schema, undo, open and save. A tool adds only its `preview(tree, place, { text, problems })`, called on every change on the same place; a cleanup it returns runs at `destroy`. Also: `editor.text()`, `update`, `on("change" | "save")`, `destroy`. It dresses itself with `--theme-*`. Three examples: `bun examples/editor/build.ts` writes `theme.html`, `puzzle.html` and `quiz.html` (with the built pq-trivia player) to `examples/editor/pages/`.

The rules: [grammar](../plan/specs/syntax/grammar.md), [questions](../plan/specs/syntax/questions.md), [tools](../plan/specs/syntax/tools.md). One example per tool is in `examples/`.

`bun test` and `bun run check`.
