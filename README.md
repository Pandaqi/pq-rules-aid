# pq-gametrees

Turn game rules and connected processes into beautiful, interactive diagrams.

A `.gametree` file is a small graph in plain text. It reads like a rulebook, or like
Markdown headings. It becomes a decision tree that you can read, print and walk through.

Made by [Pandaqi](https://pandaqi.com). The plan lives in [ROADMAP.md](ROADMAP.md) and
[`docs/milestones`](docs/milestones).

## Status

| Milestone | State |
| --- | --- |
| M0 Foundations | built |
| M1 Format, model and parser | built |
| M2 Layout | next |
| M3 Renderer and themes | not started |

M0 and M1 give you the graph model, the indented-outline parser, the Markdown-heading
parser, the canonical writer, diagnostics and the theme token layer. The layout engine
and the SVG renderer are the next milestones; until then a `GameTree` parses text and
holds the document, but draws nothing.

## Use the parser

```ts
import { parse, stringify } from "@pandaqi/pq-gametrees";

const { doc, diagnostics } = parse(text);
// doc.nodes, doc.edges, doc.meta, doc.format, doc.indent
const canonical = stringify(doc);
```

`parse` never throws on user text. Every problem becomes a diagnostic with a stable
code, a line and a column. The writer produces the canonical form; comments in a
source file are not preserved.

## Two formats, one graph

```
Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber => @act
```

```markdown
# turn: Your turn begins
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber => @act
```

A file picks a format with `format: headings` in the front matter, or by using the
`.gametree.md` extension. The default is the outline. Both forms produce the same graph.

Jumps use `=>`. The plain arrow `->` is ordinary text. Tabs and spaces are equal: a tab
advances to the next 4-column tab stop.

## Development

```sh
bun install
bun run typecheck
bun run test:unit
bun run build
bun run dev        # http://127.0.0.1:4173/examples/blank.html
```

`bun run dev` serves the repository root, so the example pages can load `dist/`.
`examples/parse.html` shows the parser and the diagnostics in the browser.
`bun run test:e2e` builds first and loads both example pages in Chromium; run
`bunx playwright install chromium` once before it.

The build writes ES modules, an IIFE bundle (`PQ_GAMETREES`), the stylesheet, the Hugo
files and the `.d.ts` files into `dist/`.

## Package layout

| Entry | What it is |
| --- | --- |
| `.` | `GameTree`, the game preset, plus the core and the parser |
| `./core` | generic `Diagram`, model, layout/render contracts, themes, messages. No parser |
| `./parser` | `parse`, `stringify`, `stringifyChecked` |
| `./auto` | mount `[data-gametree]` hosts on page load |
| `./rulebook` | optional pq-rulebook adapter (M5) |
| `./editor` | editor entry point (M6) |
| `./global` | ESM bundle that assigns `globalThis.PQ_GAMETREES` |
| `./style.css` | the theme tokens and structure |

## License

MIT. See [LICENSE.md](LICENSE.md).
