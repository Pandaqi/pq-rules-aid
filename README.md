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
| M2 Layout | built |
| M3 Renderer and themes | built |

M0–M3 give you the graph model, both parsers, the canonical writer, diagnostics, the
theme layer, a deterministic layered and manual layout engine, and an SVG renderer with
themes, groups, media, print and export.

`GameTree` mounts a live diagram in the page. It lays out and draws the tree, follows
the theme tokens and container size, and can switch direction, edge style and theme.
Print puts one tree on one A4 page. A tree that needs a scale below 0.55 shows a
large-tree hint before the print dialog. Export SVG is self-contained for text; PNG is
2× and can fail when a remote image taints the canvas.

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
      [yes] Move the robber --> @act
```

```markdown
# turn: Your turn begins
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
```

A file picks a format with `format: headings` in the front matter, or by using the
`.gametree.md` extension. The default is the outline. Both forms produce the same graph.

Jumps use `-->`. The plain arrow `->` and the key/value separator `=>` are ordinary text in a node.
Tabs and spaces are equal: a tab advances to the next 4-column tab stop.

In a heading document, optional fields can go on their own lines:

```markdown
## Take one action
note => Exactly one action per turn.
rule => gameplay
```

The key is case-insensitive. Known keys set node fields or the incoming edge. Use a `{...}`
block for a jump edge, or for an unknown key.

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
`examples/render.html` switches trees, themes, directions and edge styles, and tries
print, SVG and PNG. `examples/layout-debug.html` draws the routes and reports overlaps.
`bun run test:e2e` builds first and loads the example pages in Chromium; run
`bunx playwright install chromium` once before it.

The build writes ES modules, an IIFE bundle (`PQ_GAMETREES`), the stylesheet, the Hugo
files and the `.d.ts` files into `dist/`.

## Package layout

| Entry | What it is |
| --- | --- |
| `.` | `GameTree`, the game preset, plus the core and the parser |
| `./core` | generic `Diagram`, model, layout/render, themes, messages. No parser |
| `./parser` | `parse`, `stringify`, `stringifyChecked` |
| `./auto` | mount `[data-gametree]` hosts on page load |
| `./rulebook` | optional pq-rulebook adapter (M5) |
| `./editor` | editor entry point (M6) |
| `./global` | ESM bundle that assigns `globalThis.PQ_GAMETREES` |
| `./style.css` | the theme tokens and structure |

## License

MIT. See [LICENSE.md](LICENSE.md).
