# Getting started

Install the package and its stylesheet:

```sh
bun add @pandaqi/pq-gametrees
```

```ts
import { GameTree } from "@pandaqi/pq-gametrees";
import "@pandaqi/pq-gametrees/style.css";
```

## Three ways to mount

**Programmatic.** Give the class a host element and inline text:

```ts
const tree = new GameTree(document.querySelector("#tree")!, {
  text: "Your turn begins @turn\n  Roll the dice\n  Take one action @act\n",
});
```

**Declarative.** Import the element and write the text in the page. The element is
`<pq-gametree>` and reads its text from its content:

```html
<script type="module" src="/node_modules/@pandaqi/pq-gametrees/dist/auto.js"></script>
<pq-gametree theme="pandaqi" height="520px">
Your turn begins @turn
  Roll the dice
  Take one action @act
</pq-gametree>
```

**Global bundle.** Load one file and use `globalThis.PQ_GAMETREES`:

```html
<link rel="stylesheet" href="dist/style.css" />
<script src="pq-gametrees.global.js"></script>
<script>
  const tree = new PQ_GAMETREES.GameTree(document.querySelector("#tree"), {
    text: "Start\n  Next\n",
  });
</script>
```

The global bundle includes the game preset. Pages that only need a generic diagram use
`./core`, which carries no parser and no game preset.

## Load a file

Pass `src` instead of `text`. The tree fetches the file after the first paint and shows the
parse problems inline:

```ts
new GameTree(host, { src: "/trees/catan.gametree" });
```

`src` documents are read-only on disk. The editor can change them in memory; download the
result to keep the change.

## Height, theme, direction

```ts
new GameTree(host, {
  text,
  theme: "pandaqi",     // pandaqi or neutral, or a custom data-theme name
  direction: "right",   // down, right, up, left
  height: "min(70vh, 720px)",
  toolbar: true,
  settings: true,
  persist: false,       // do not store display settings in localStorage
});
```

The stylesheet sets a default height of 560 px. The host must have a width; the tree fits
its container and listens for size changes.

## Browser support

Current Chrome, Firefox and Safari. No Internet Explorer. The renderer is plain SVG and
the code has no polyfills. `ResizeObserver`, `Intl` and CSS container queries are used
where available; a missing feature degrades the layout, not the content.

## Parser only

```ts
import { parse, stringify } from "@pandaqi/pq-gametrees/parser";

const { doc, diagnostics } = parse(text);
const canonical = stringify(doc);
```

`parse` never throws on user text. Every problem becomes a diagnostic with a stable code,
a line and a column.
