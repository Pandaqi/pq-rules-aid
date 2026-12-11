---
layout: home

hero:
  name: PQ Gametrees
  text: Follow one turn. Skip the wall of text.
  tagline: Decision trees and connected diagrams for game rules. Write text, get a clear tree you can read, print, walk and edit in the page.
  image:
    src: /screenshot.png
    alt: The Catan turn tree in the gallery
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Open the gallery
      link: https://gametrees.pandaqi.com

features:
  - title: Two syntaxes, one graph
    details: Write an outline or Markdown headings. Jumps use -->, labels use [yes]. Both forms parse to the same graph.
  - title: Built for the page
    details: A web component, a programmatic class, a global bundle and a Hugo shortcode. The core has no parser, so non-game pages stay small.
  - title: Read, walk, print
    details: Hover and trace, a step-by-step walk with keyboard support, one-page print, SVG and PNG export, and reduced motion.
  - title: Edit in place
    details: Enter edit mode, drag nodes, drag the round handle to link two nodes, type inline, undo, and download or share the text.
  - title: Not only game trees
    details: The generic core draws org charts, process flows and lore graphs. Presets add kinds, shapes, icons and messages.
  - title: No new dependencies
    details: The package is plain TypeScript and SVG. The gallery and docs are static builds; there is no server.
---

## Thirty seconds

```ts
import { GameTree } from "@pandaqi/pq-gametrees";

const tree = new GameTree(document.querySelector("#tree"), {
  text: "Your turn begins\n  Roll the dice\n    Rolled a 7? @seven\n      [yes] Move the robber --> @act\n  Take one action @act",
});
```

The tree mounts, fits its container, follows the theme tokens and offers read and walk
modes. Add `import "@pandaqi/pq-gametrees/style.css"` once in your app.

See [Getting started](/guide/getting-started) for the element form and the parser, or
[the syntax](/guide/syntax) for every format rule.
