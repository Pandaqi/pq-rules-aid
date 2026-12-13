# Quickstart

This page puts a tree on your web page.
It takes a few minutes.

## Before you start

You need two things:

- A page where you can add HTML and a script.
- A container element with a width.

The tree reads its width from the container.
On a very narrow container the tree stays readable, but it can be wider than the screen.

## Install

```sh
bun add @pandaqi/pq-gametrees
```

With npm:

```sh
npm install @pandaqi/pq-gametrees
```

## Add the styles

Import the stylesheet once in your app:

```ts
import "@pandaqi/pq-gametrees/style.css"
```

If you use plain HTML, link the built file instead:

```html
<link rel="stylesheet" href="/vendor/pq-gametrees/style.css" />
```

## Mount a tree

```html
<div id="tree" style="height: 560px"></div>
```

```ts
import { GameTree } from "@pandaqi/pq-gametrees"

const tree = new GameTree(document.querySelector("#tree")!, {
  text: `What do you want to do? @turn
  Roll the dice
  Take one action @act`,
})
```

The tree appears as soon as the constructor runs.
It fits the container and listens for size changes.

## Or use the HTML element

Load the auto entry once:

```html
<script type="module" src="/vendor/pq-gametrees/auto.js"></script>
```

Then write the tree in the page:

```html
<pq-gametree theme="pandaqi" height="520px">
  <script type="text/plain">
What do you want to do? @turn
  Roll the dice
  Take one action @act
  </script>
</pq-gametree>
```

The `text/plain` script keeps the indentation.
Text placed directly in the element is also read, but HTML formatting can remove spaces.

The element also accepts `src`:

```html
<pq-gametree src="/trees/catan.gametree" height="560px"></pq-gametree>
```

## Or use one script tag

For a page without a build step:

```html
<link rel="stylesheet" href="pq-gametrees/style.css" />
<script src="pq-gametrees/pq-gametrees.global.js"></script>
<script>
  new PQ_GAMETREES.GameTree(document.querySelector("#tree"), {
    text: "Start\n  Next\n",
  })
</script>
```

This bundle includes the game parser and the game preset.
It has the English interface only.
Add `pq-gametrees.<code>.global.js` for another language, before you create the tree:

```html
<script src="pq-gametrees/pq-gametrees.global.js"></script>
<script src="pq-gametrees/pq-gametrees.de.global.js"></script>
```

## Choose a file or inline text

`text` is best for short trees that live with the page.
`src` is best for a file you edit on its own.

```ts
const tree = new GameTree(host, {
  src: "/trees/catan.gametree",
  filename: "catan.gametree",
})
```

A file can use the outline syntax or Markdown headings.
The extension decides the format:

- `.gametree` means outline.
- `.gametree.md` means headings.

You can override it:

```ts
const tree = new GameTree(host, {
  src: "/trees/flow.md",
  format: "headings",
})
```

## Set the height

The stylesheet gives the host a default height of 560 px.
Change it with the option or with CSS.

```ts
const tree = new GameTree(host, { text, height: "min(70vh, 720px)" })
```

```css
#tree {
  --pq-tree-height: 640px;
}
```

The tree is 560px tall by default.
Set a height when you want a different one.

## Pick a theme and a direction

```ts
const tree = new GameTree(host, {
  text,
  theme: "pandaqi",
  direction: "right",
})
```

Themes are `pandaqi` and `neutral`.
Any other name waits for your own CSS block.
Read [Themes](/guide/themes) for the token list.

Directions are `down`, `right`, `up` and `left`.
The tree is laid out again for each direction, so the text stays upright.

## Keep it short

Start with the short view:

```ts
const tree = new GameTree(host, {
  text,
  brief: true,
  loopbacks: "auto",
})
```

The short view keeps the start and the first child level.
A cut branch shows a tag with the number of hidden steps.
The full tree is one setting away.

- Open Display settings and set Detail to Full.
- Call `tree.setBrief(false)`.
- In the gallery, use Show the full tree.

- `loopbacks` is `auto` by default in a game tree.
- A plain diagram keeps every return path by default.
- A long return edge becomes a short tag such as `↩ Start`.
- Set `loopbacks: "full"` to draw every return edge.
- In a file, use `brief: true` and `loopbacks: auto` in the front matter.

Read [Languages](/guide/i18n) for a tree file per language.

## Turn the chrome off

```ts
const tree = new GameTree(host, {
  text,
  toolbar: false,
  settings: false,
  persist: false,
})
```

Use this for a small preview.
With `toolbar: false`, call `tree.play()` yourself if you want walk mode.

## Check that it worked

Open the page.

- The tree should fill the container.
- The toolbar should appear at the top.
- Hovering a node should highlight it.
- A file load should show a readable error if the path is wrong.
- The short view should show a tag on a cut branch.

If the page is blank, check these first:

| Problem | What to check |
| --- | --- |
| No tree, no error | The host has a width and a height |
| A fetch error | The `src` path is correct and the server serves the file |
| Text looks small | The container is narrow, so the tree is scaled down |
| No styles | `style.css` is loaded |
| A parse error | The banner names the line and the fix |

## Use the parser alone

```ts
import { parse, stringify } from "@pandaqi/pq-gametrees/parser"

const { doc, diagnostics } = parse(text)
const canonical = stringify(doc)
```

`parse` never throws on user text.
Every problem becomes a diagnostic with a code, a line and a column.

## Browser support

Current Chrome, Firefox and Safari.
No Internet Explorer and no polyfills.

The renderer is plain SVG.
`ResizeObserver`, `Intl` and container queries are used when they exist.
A missing feature changes the layout, not the content.
