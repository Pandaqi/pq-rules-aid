# Generic core

`./core` is the diagram engine without the game parser or the game preset. It draws any
connected graph: org charts, process flows, lore maps.

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core";
import type { GraphDoc, Preset } from "@pandaqi/pq-gametrees/core";

const doc: GraphDoc = {
  meta: { title: "Release flow" },
  nodes: [
    { id: "a", text: "Request", kind: "step" },
    { id: "b", text: "Review", kind: "step" },
  ],
  edges: [{ id: "a->b:0", from: "a", to: "b", role: "child", style: "orthogonal" }],
};

new Diagram(host, { doc, direction: "right" });
```

`Diagram` is the same class that `GameTree` wraps. The game preset adds the parser,
`setText`, walk mode and the rulebook defaults.

## A preset

A preset is presentation defaults, shapes and messages. It cannot carry a document, a
parser, a measure function or an event handler.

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
      const notch = Math.min(18, box.h / 3, box.w / 4);
      return `M ${notch} 0 H ${box.w} V ${box.h} H ${notch} L 0 ${box.h / 2} Z`;
    },
  },
  icons: { ship: ["M4 12 L20 4 L14 20 L11 13 Z"] },
  messages: { "toolbar.fit": "Fit" },
};

new Diagram(host, { doc, preset: flowPreset });
```

| Field | Effect |
| --- | --- |
| `defaults` | theme, direction, edge style, font size, gaps, padding, motion, locale |
| `features` | `walk` and `rulebook`; the core only creates a Play button when `walk` is true |
| `kinds` | shape per kind; also `shapeFor(kind)` |
| `shapes` | a path function per custom shape; see `NodeBox` |
| `icons` | path strings per icon token |
| `messages` | a partial bundle |

## Custom layout

```ts
import type { LayoutEngine } from "@pandaqi/pq-gametrees/core";

const radial: LayoutEngine = {
  layout(doc, context) {
    // BFS depth, place on rings, then return { boxes, routes, groups, bounds }
  },
};
```

The interface gets the document and a context with the measure function and options. It
returns boxes, routes, group boxes and bounds. The renderer draws the result; nothing is
cached between engines. `examples/generality/radial.ts` is a working 60-line engine and
the unit test uses it.

## Themes are CSS

There is no theme object. `theme` sets `data-theme` on the host and your CSS reads the
tokens. The process flow defines a dark `blueprint` theme in a page-local `<style>` block.
See [Themes](/guide/themes).

## The three demos

| Page | Proves |
| --- | --- |
| `examples/generality/org.html` | layered down, 12 people, a matrix merge, two group boxes, images and icons |
| `examples/generality/flow.html` | parser + custom kinds, a tag shape, a custom theme, a dashed exception, no walk |
| `examples/generality/lore.html` | manual layout, cycles, a self-loop, Dutch messages, a dark theme, group boxes |

None imports `GameTree`, the rulebook adapter or the editor. The flow page uses the generic
`parse()` from `./parser`; the other two build a `GraphDoc` by hand.

## Island rules

`src/index.ts` does not import the editor. `src/core.ts` does not import the parser, the
game preset, the rulebook adapter or the editor. An architecture test enforces both. A
page that imports `./core` downloads no game-specific code, and a page that imports only
the viewer downloads no editor.
