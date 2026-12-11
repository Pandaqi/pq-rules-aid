# Generic diagrams

The core entry draws any connected graph.
It has no game parser and no game preset.
Use it for an org chart, a process flow or a lore map.

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core"
import type { GraphDoc } from "@pandaqi/pq-gametrees/core"

const doc: GraphDoc = {
  meta: { title: "Release flow" },
  nodes: [
    { id: "a", text: "Request", kind: "step" },
    { id: "b", text: "Review", kind: "step" },
  ],
  edges: [{ id: "a->b:0", from: "a", to: "b", role: "child", style: "orthogonal" }],
}

new Diagram(host, { doc, direction: "right" })
```

`Diagram` is the class that `GameTree` wraps.
The game preset adds the parser, `setText`, walk mode and rulebook defaults.

## A preset

A preset holds presentation defaults, kinds, shapes, icons and messages.
It cannot carry a document, a parser, a measure function or an event handler.

```ts
const flowPreset: Preset = {
  id: "flow",
  defaults: {
    direction: "right",
    edgeStyle: "orthogonal",
    theme: "blueprint",
    fontSize: 14,
  },
  features: { walk: false },
  kinds: { step: { shape: "rounded" }, document: { shape: "tag" } },
  shapes: {
    tag(box) {
      const notch = Math.min(18, box.h / 3, box.w / 4)
      return `M ${notch} 0 H ${box.w} V ${box.h} H ${notch} L 0 ${box.h / 2} Z`
    },
  },
  icons: { ship: ["M4 12 L20 4 L14 20 L11 13 Z"] },
  messages: { "toolbar.fit": "Fit" },
}

new Diagram(host, { doc, preset: flowPreset })
```

| Field | Effect |
| --- | --- |
| `defaults` | Theme, direction, edge style, font size, gaps, padding, motion, locale |
| `features` | `walk` and `rulebook`. The Play button appears only when `walk` is true |
| `kinds` | A shape per kind |
| `shapes` | A path function per custom shape |
| `icons` | Path strings per icon token |
| `messages` | A partial message bundle |

## A custom layout

```ts
import type { LayoutEngine } from "@pandaqi/pq-gametrees/core"

const radial: LayoutEngine = {
  layout(doc, context) {
    // BFS depth, place nodes on rings, return boxes, routes, groups and bounds.
  },
}
```

The engine gets the document and a context with the measure function and the options.
It returns boxes, routes, optional group boxes and bounds.
The renderer draws the result.

`examples/generality/radial.ts` is a working 60-line engine.
The unit test uses it.

## Themes are CSS

There is no theme object.
`theme` sets `data-theme` on the host.
Your CSS reads the tokens.

The process flow demo defines a dark `blueprint` theme in a page-local style block.
Read [Themes](/guide/themes) for the token list.

## Three examples

| Page | What it shows |
| --- | --- |
| `examples/generality/org.html` | A layered org chart, a matrix merge, two group boxes, images and icons |
| `examples/generality/flow.html` | A parsed flow with custom kinds, a custom shape, a custom theme and no walk |
| `examples/generality/lore.html` | Manual layout, cycles, a self loop, Dutch messages, a dark theme and group boxes |

None of them imports `GameTree`, the rulebook adapter or the editor.
The flow page uses the generic parser entry.
The other two build a `GraphDoc` by hand.

## Island rules

The core never imports the parser, the game preset, the rulebook adapter or the editor.
The architecture test enforces this.

A page that imports the core downloads no game code.
A page that imports only the viewer downloads no editor.
