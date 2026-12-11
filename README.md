# pq-gametrees

Decision trees and connected diagrams for game rules. Write text, get a clear tree you
can read, print, walk, edit and share.

![The Catan turn tree in the gallery](docs/public/screenshot.png)

Rulebooks are walls of text. A tree shows the next choice, not every rule. One turn per
tree is enough to start playing tonight.

Made by [Pandaqi](https://pandaqi.com). Gallery: <https://gametrees.pandaqi.com>.
Docs: <https://pandaqi.github.io/pq-gametrees/>.
npm: <https://www.npmjs.com/package/@pandaqi/pq-gametrees>.

## Install

```sh
bun add @pandaqi/pq-gametrees
# or
npm install @pandaqi/pq-gametrees
```

```ts
import { GameTree } from "@pandaqi/pq-gametrees";
import "@pandaqi/pq-gametrees/style.css";
```

## Three ways to mount

**Programmatic.**

```ts
new GameTree(document.querySelector("#tree")!, {
  text: "Your turn begins @turn\n  Roll the dice\n  Take one action @act\n",
});
```

**Declarative.** Load `dist/auto.js` once; the element reads its own text.

```html
<pq-gametree theme="pandaqi" height="520px">
Your turn begins @turn
  Roll the dice
  Take one action @act
</pq-gametree>
```

**Global bundle.**

```html
<script src="pq-gametrees.global.js"></script>
<script>new PQ_GAMETREES.GameTree(document.querySelector("#tree"), { text });</script>
```

## The syntax in ten lines

```
Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @act
      [no] Produce resources --> @act
  Take one action @act
```

```markdown
# turn: Your turn begins
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
```

Indentation makes children. `@id` names a node, `[yes]` labels the edge, `-->` jumps to
another node. Markdown headings work too; `format: headings` or a `.gametree.md` extension
selects that form. Both produce the same graph.

## What you get

- Read mode with hover, trace, a detail card and an outline list.
- Walk mode: one choice at a time, keyboard support, reduced motion.
- One-page print, SVG and PNG export.
- Two themes (`pandaqi`, `neutral`), custom themes in CSS, dark mode, centered node text.
- Strict line separation as an optional display setting (off by default).
- An editor entry: drag nodes, drag a node's handle (or Alt+drag) to link, drop on empty
  space to create a connected step, self loops, double-click a line to split it, type
  inline, Delete to remove, undo, drafts, format switch, share links.
- A generic core for org charts, process flows and lore maps. No parser and no game preset.

## Package layout

| Entry | What it is |
| --- | --- |
| `.` | `GameTree`, the game preset, the core and the parser |
| `./core` | generic `Diagram`, model, layout, renderer, messages. No parser |
| `./parser` | `parse`, `stringify`, `stringifyChecked` |
| `./auto` | mount `[data-gametree]` and `<pq-gametree>` on load |
| `./editor` | editor, pure operations, share helpers |
| `./rulebook` | pq-rulebook adapter |
| `./global` | ESM bundle for `globalThis.PQ_GAMETREES` |
| `./style.css` | tokens, structure and print styles |
| `./hugo/*` | shortcode and partial |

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

`bun run test:e2e` builds and runs Playwright in Chromium (`bunx playwright install chromium`
once). `bun run docs:dev` serves the docs.

## Bundle sizes

Gzip: main entry 45 KB, generic core 36 KB, global bundle 46 KB, editor 26 KB, CSS
7.5 KB. Source maps are included in the package. The core draws with no parser.

## Browser support

Current Chrome, Firefox and Safari. No Internet Explorer, no polyfills.

## License

MIT. See [LICENSE.md](LICENSE.md).

The core is generic; `GameTree` is the game preset.
