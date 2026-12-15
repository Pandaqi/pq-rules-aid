# pq-rules-aid

Draw a decision tree for a game's turn.
Write plain text.
Get a clear diagram you can read, print, walk and edit in the page.

- Made by [Pandaqi](https://pandaqi.com).
- Gallery: <https://rulesaid.pandaqi.com>.
- Docs: <https://pandaqi.github.io/pq-rules-aid/>.
- npm: <https://www.npmjs.com/package/@pandaqi/pq-rules-aid>.

![The Catan turn tree in the gallery](docs/public/screenshot.png)

## Quickstart

Install the package:

```sh
bun add @pandaqi/pq-rules-aid
```

With npm:

```sh
npm install @pandaqi/pq-rules-aid
```

Add a container with a height:

```html
<div id="tree" style="height: 560px"></div>
```

Mount the tree:

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"
import "@pandaqi/pq-rules-aid/style.css"

const tree = new RulesAid(document.querySelector("#tree")!, {
  text: `What do you want to do? @turn
  Roll the dice
  Take one action @act`,
})
```

That is the whole setup.
The tree fills its container and reacts to size changes.

The [quickstart](https://pandaqi.github.io/pq-rules-aid/guide/getting-started) also shows the `<pq-rules-aid>` element and the code-plus-language script setup.

## Write a tree

- Indentation makes children.
- `@id` names a step.
- `[yes]` labels a choice.
- `-->` jumps to another step.

```ruletree
What do you want to do? @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @act
      [no] Produce resources --> @act
  Take one action @act
```

Markdown headings work too.
Both forms make the same graph.

```markdown
# turn: What do you want to do?
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
```

- Use a `.ruletree` file for the outline form.
- Use `.ruletree.md` for the heading form.
- Set `format: headings` in the front matter if the file has another extension.

## What you get

- Read mode with hover, a detail card and an outline list.
- Walk mode with one choice at a time and keyboard support.
- A short view that keeps the first choices and tags the rest.
- Short loopback stubs instead of long arrows across the tree.
- One-page print, SVG export and PNG export.
- Step links that open one node and keep it in the URL.
- A gallery with tag filters, a random-tree button and a filter-aware URL.
- Edit mode with drag, resize, inline text, undo, drafts and share links.
- Friendly `pandaqi`, `playful` and `neutral` themes, custom themes in CSS, and dark mode.
- Fourteen interface languages (the same list as pq-game-buddy), plus one tree file per language.
- A generic core for org charts, process flows and lore maps.

## Languages

The interface ships in English, Dutch, German, French, Spanish, Italian, Portuguese,
Indonesian, Turkish, Vietnamese, Polish, Japanese, Chinese and Korean.
These are the same fourteen languages as pq-game-buddy.
Set `locale: "de"` to use German.

No language sits in the main bundle.
Every table, English included, is a lazy chunk.
Without `locale`, the tree follows the page or browser language when it ships.
A page downloads only the table it uses.

A tree file can have one variant per language:

```text
turn.ruletree
turn.de.ruletree
turn.fr.ruletree
```

The base file is the fallback.
The loader picks `turn.de.ruletree` when the locale is German.
Every gallery tree has a file for all seven tree languages: English, Dutch, German,
French, Spanish, Italian and Portuguese.
The other seven interface languages show the English tree with a note.

The gallery switches the interface with `?lang=de`.
It shows a tree's German file when one exists and a note when it does not.

A new language is data: add `src/i18n/messages/<code>.ts` and `site/app/locales/<code>.ts`, then run `bun run locales`.
No code or list changes.
The [language guide](https://pandaqi.github.io/pq-rules-aid/guide/i18n) covers the script-tag build, auto-detection and inline texts.

With a script tag, the code bundle has no language.
Load one language file next to it:

```html
<script src="pq-rules-aid/pq-rules-aid.global.js"></script>
<script src="pq-rules-aid/pq-rules-aid.en.global.js"></script>
```

## Use it with pq-rulebook

Add a section ID to a node:

```ruletree
Take one action @act {rule: gameplay}
```

Mount the tree after the rulebook is ready:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"
import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook"

loadRulebook({
  onReady: (api) => {
    mountRulebookTrees({ api, autoBind: true, follow: true })
  },
})
```

A node click opens its section.
A section header click highlights the matching node.

The full pandaqi.com setup is in [docs/guide/pandaqi.md](docs/guide/pandaqi.md).
It lists the exact files to change and the order to change them.

## Use it with pq-game-buddy

pq-game-buddy can show a turn guide for its templates.
Add a `[tree]` section to a template:

```text
[tree]
src: catan-turn
```

`src` takes a bundled tree id, a URL or path, or the name of a local `.ruletree` file that the player imported in the app.
For a small tree, put the outline in the template itself:

```text
[tree]
text: |
  What do you want to do? @turn
    Roll the dice
    Take one action @act
```

The session shows a **Turn guide** button only when the template has a tree.
The guide loads on demand and opens in a full-screen overlay that follows the Game Buddy theme.
It speaks every Game Buddy language and falls back to English tree text with a note.

Game Buddy installs this package from npm.
A build without the package and without tree buttons is also possible:

```sh
bun run build:without-rules-aid
```

The full setup, template format and authoring steps are in [docs/guide/game-buddy.md](docs/guide/game-buddy.md).

## Package layout

The [API reference](https://pandaqi.github.io/pq-rules-aid/reference/api) lists every entry point.

## Code size

- A code file has at most 500 lines, including CSS.
- A folder has at most about 12 entries.

`bun run check:size` checks both, and `bun run test` runs it first. Split by
responsibility, not by cutting a file in half. The locale data folders
(`src/i18n/messages/`, `src/i18n/global/`, `site/app/locales/`) are exempt from
the folder entry count, because each language adds one file; the line limit still
applies. Large stylesheets live in `src/theme/parts/` and `site/styles/`; the build
joins each into one file. See [CONTRIBUTING.md](CONTRIBUTING.md)
for the layout and the checks.

## Development

```sh
bun install
bun run typecheck
bun run test:unit
bun run build
bun run build:gallery
bun run docs:build
bun run dev        # http://127.0.0.1:4173/examples/blank.html
```

- `bun run test:e2e` builds the package and runs Playwright in Chromium.
- Run `bunx playwright install chromium` once.
- `bun run docs:dev` serves the docs.

## Browser support

Current Chrome, Firefox and Safari.
No Internet Explorer and no polyfills.

## License

MIT. See [LICENSE.md](LICENSE.md).

The core is generic.
`RulesAid` is the game preset.
