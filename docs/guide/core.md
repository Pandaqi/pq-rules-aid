# Generic diagrams

The core entry draws any connected graph. It has no game parser and no game preset. Use it for an org chart, a process flow or a lore map.

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core"
import type { GraphDoc } from "@pandaqi/pq-gametrees/core"
import "@pandaqi/pq-gametrees/style.css"

const doc: GraphDoc = {
  meta: { title: "Release flow" },
  nodes: [
    { id: "request", text: "Request a change", kind: "step" },
    { id: "review", text: "Review it", kind: "step" },
    { id: "ship", text: "Ship it", kind: "end" },
  ],
  edges: [
    { id: "request->review:0", from: "request", to: "review", role: "child" },
    { id: "review->ship:1", from: "review", to: "ship", role: "child" },
  ],
}

new Diagram(host, { doc, direction: "right", edgeStyle: "orthogonal" })
```

- The host needs a width and a height.
- Load the stylesheet once.
- `Diagram` reads the document. It does not parse text.

## Core or the main entry

| Use | Entry |
| --- | --- |
| You already have a `GraphDoc` | `/core` |
| You want to parse `.gametree` text yourself | `/core` plus `/parser` |
| You want `GameTree`, game defaults, walk mode and localized text files | `@pandaqi/pq-gametrees` |

`GameTree` adds the parser, the game preset and file loading. A page that imports only `/core` downloads none of that.

## The document

A `GraphDoc` has three parts:

- `meta`: a string record.
- `nodes`: the boxes.
- `edges`: the links.

Common `meta` keys:

| Key | Effect |
| --- | --- |
| `title` | Visible SVG title and accessible name |
| `start` | ID of the start node. Without it, the first root is the start |
| `theme` | Theme name |
| `direction` | `down`, `right`, `up` or `left` |
| `edgeStyle` | `curve`, `orthogonal` or `straight` |
| `motion` | `auto`, `full`, `reduced` or `none` |
| `locale` | Interface language |
| `brief` | `true`, `false` or `auto` |
| `loopbacks` | `auto` or `full` |

A node needs an `id`, `text` and `kind`. Common extra fields:

- `note`: longer text for the detail card.
- `group`: label for a group box.
- `shape`: a built-in shape or a custom shape name.
- `media`: an image or icon. See [Images and icons](/guide/media).
- `classes`: extra CSS class names.
- `rule`: a section ID for the rulebook adapter.
- `pos` and `size`: a manual centre and size for the manual engine.

An edge needs an `id`, `from` and `to`. Common extra fields:

- `role: "child"` marks a tree edge. The outline and the start detection use it.
- `label`: text on the line.
- `style`, `dash`, `arrow`, `width`.
- `ports`: `{ from, to }`, each `auto`, `top`, `right`, `bottom` or `left`.
- `icon`: a built-in icon name or an image URL.

Keep edge IDs stable and unique. `${from}->${to}:${index}` is the convention.

## A preset

A preset holds presentation defaults, kinds, shapes, icons and messages. It cannot carry a document, a parser, a measure function or an event handler.

```ts
import type { Preset } from "@pandaqi/pq-gametrees/core"

const flowPreset: Preset = {
  id: "flow",
  defaults: {
    direction: "right",
    edgeStyle: "orthogonal",
    theme: "blueprint",
    fontSize: 14,
  },
  features: { walk: false },
  shapeFor(kind) {
    return kind === "document" ? "tag" : "rounded"
  },
  shapes: {
    tag(box) {
      const notch = Math.min(18, box.h / 3, box.w / 4)
      return `M ${notch} 0 H ${box.w} V ${box.h} H ${notch} L 0 ${box.h / 2} Z`
    },
  },
  icons: {
    ship: ["M4 12 L20 4 L14 20 L11 13 Z"],
  },
  messages: {
    strings: { "toolbar.fit": "Fit" },
  },
}

new Diagram(host, { doc, preset: flowPreset })
```

| Field | Effect |
| --- | --- |
| `defaults` | Theme, direction, edge style, font size, node width, gaps, padding, motion, locale and loopbacks |
| `features.walk` | Adds the Play button and enables walk mode |
| `shapeFor(kind)` | Returns the shape for a node kind |
| `shapes` | A path function per custom shape |
| `icons` | Path strings per icon name |
| `messages` | A partial message table, merged over the loaded language |

A shape function gets a box with `w` and `h`. It returns SVG path data in node-local coordinates, where `0 0` is the top-left corner.

`features.editor` exists on the type but the core does not read it. The editor is a separate entry that adds its own button.

## Events and methods

```ts
const off = tree.on("nodeclick", ({ node }) => {
  console.log(node.id)
})
```

| Event | Payload |
| --- | --- |
| `nodeclick` | `{ node }` |
| `change` | `{ doc, diagnostics }` |
| `render` | `{ doc }`. After every SVG render |
| `settings` | `{ settings }` |
| `messages` | `{ messages }`. After a language table arrives or changes |
| `ruleclick` | `{ rule, node? }` |
| `walkstep` | `{ node, edge?, path }`. With walk mode |
| `walkend` | `{ node, path }`. With walk mode |
| `select` | `{ node }`. The open step, or `null` when it closes |

`on()` returns an unsubscribe function.

The common methods are:

- `setDoc(doc, diagnostics?)`
- `setTheme(name)`, `setDirection(dir)`, `setEdgeStyle(style)`
- `setView("tree" | "list")`, `setBrief(bool)`
- `setSettings(patch)`, `setLayoutOptions(patch)`
- `fit()`, `select(id)`, `openStep(id)`, `play(from?)`, `stop()`
- `print()`, `downloadSVG()`, `downloadPNG()`
- `destroy()`

Read the [API reference](/reference/api) for every option and event.

## Custom layout

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core"
import type { LayoutEngine } from "@pandaqi/pq-gametrees/core"
// doc comes from the first example.

const row: LayoutEngine = {
  id: "row",
  layout(doc, context) {
    // Place the nodes with context.measure and context.options.
    // This empty result is a valid starting point.
    return { boxes: new Map(), routes: [], bounds: { x: 0, y: 0, w: 0, h: 0 } }
  },
}

new Diagram(host, { doc, layout: { engine: row } })
```

- `id` is required.
- `context.measure(text, style)` returns a text width.
- `context.options` holds every layout setting, with defaults filled in.
- The result is `{ boxes, routes, groups?, bounds }`.
- `boxes` is a `Map` from node ID to a box with `x`, `y`, `w`, `h`, `lines`, `kind`, `shape` and `pinned`.
- `routes` is a list of waypoints and optional label positions.

`examples/generality/radial.ts` is a working ring engine.

## Run layout and render alone

Layout is pure. It runs without a DOM when you pass a measure function:

```ts
import { layout } from "@pandaqi/pq-gametrees/core"

const result = layout(doc, {
  measure: (text, style) => text.length * style.fontSize * 0.55,
})
```

The renderer needs a document:

```ts
import { render } from "@pandaqi/pq-gametrees/core"

const svg = render(doc, result, { document })
```

This is useful for tests with a DOM implementation and for tools that already have a document. A browser page normally uses `Diagram`, which does both and adds the chrome.

## Themes are CSS

`theme` sets `data-theme` on the host. Your CSS defines the tokens. There is no theme object.

Read [Themes](/guide/themes) for the token list.

## Examples

| Page | What it shows |
| --- | --- |
| `examples/generality/org.html` | A layered org chart, a merge, group boxes, images and icons |
| `examples/generality/flow.html` | A parsed flow with custom kinds, a custom shape, a custom theme and no walk |
| `examples/generality/lore.html` | Manual layout, cycles, a self loop, Dutch messages, a dark theme and group boxes |

## Technical details

The core never imports the parser, the game preset, the rulebook adapter or the editor.

- A page that imports `/core` loads no game code.
- A page that imports the viewer loads no editor.
- The architecture test enforces this.
