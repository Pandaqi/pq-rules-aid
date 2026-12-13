# Quickstart

This page puts a tree on a web page.
You need a page where you can edit HTML and a script.
It takes about five minutes.

## 1. Install the package

```sh
bun add @pandaqi/pq-gametrees
```

With npm:

```sh
npm install @pandaqi/pq-gametrees
```

## 2. Add the stylesheet

Import it once in your app:

```ts
import "@pandaqi/pq-gametrees/style.css"
```

If you use plain HTML, link the built file instead:

```html
<link rel="stylesheet" href="/vendor/pq-gametrees/style.css" />
```

## 3. Add a container

The tree reads its size from the container.
Give it a height.

```html
<div id="tree" style="height: 560px"></div>
```

## 4. Mount the tree

```ts
import { GameTree } from "@pandaqi/pq-gametrees"

const tree = new GameTree(document.querySelector("#tree")!, {
  text: `What do you want to do? @turn
  Roll the dice
  Take one action @act`,
})
```

The tree appears at once.
It fills the container and reacts to size changes.

## 5. Check the result

Open the page and check these points:

- The tree fills the container.
- The toolbar appears above the tree.
- Hovering a step highlights it.
- The step text is the text you wrote.

If the page is empty, read [If it does not work](#if-it-does-not-work).

## Use a file instead of inline text

Inline text is fine for a short tree.
A file is better for a real turn.

```ts
const tree = new GameTree(host, {
  src: "/trees/catan.gametree",
  filename: "catan.gametree",
})
```

The extension picks the format:

- `.gametree` is the outline form.
- `.gametree.md` is the heading form.

You can force a format when the file has another extension:

```ts
const tree = new GameTree(host, {
  src: "/trees/flow.md",
  format: "headings",
})
```

Read [Write a tree](/guide/syntax) for the syntax.

## Use the HTML element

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

The `text/plain` block keeps the indentation.
Text placed directly in the element also works, but the HTML parser can remove spaces.

The element also accepts a file:

```html
<pq-gametree src="/trees/catan.gametree" height="560px"></pq-gametree>
```

## Use script tags

For a page without a build step, load the all-in-one code bundle and **one language file**:

```html
<link rel="stylesheet" href="pq-gametrees/style.css" />
<script src="pq-gametrees/pq-gametrees.global.js"></script>
<script src="pq-gametrees/pq-gametrees.en.global.js"></script>
<script>
  new PQ_GAMETREES.GameTree(document.querySelector("#tree"), {
    text: "Start\n  Next\n",
  })
</script>
```

The code bundle has no interface text.
Each language file registers one language.
Use `pq-gametrees.de.global.js` for German, `pq-gametrees.fr.global.js` for French, and so on.

Load the language file before you create the tree.
Load more than one if you want the language picker.

Read [Languages](/guide/i18n) for the full list and the lazy module build.

## Common changes

Set the height with an option:

```ts
const tree = new GameTree(host, { text, height: "min(70vh, 720px)" })
```

Or with CSS:

```css
#tree {
  --pq-tree-height: 640px;
}
```

Pick a theme and a direction:

```ts
const tree = new GameTree(host, {
  text,
  theme: "pandaqi",
  direction: "right",
})
```

- Themes: `pandaqi`, `playful` and `neutral`. Any other name waits for your own CSS block.
- Directions: `down`, `right`, `up` and `left`.

Start with the short view:

```ts
const tree = new GameTree(host, {
  text,
  brief: true,
  loopbacks: "auto",
})
```

The short view keeps the first choices and tags the hidden branches.
Open the Display settings to switch to the full tree.

Hide the chrome for a small preview:

```ts
const tree = new GameTree(host, {
  text,
  toolbar: false,
  settings: false,
  persist: false,
})
```

Use another language:

```ts
const tree = new GameTree(host, { text, locale: "de" })
```

The interface language does not translate the tree text.
Read [Languages](/guide/i18n) for tree files per language.

## If it does not work

| Problem | What to check |
| --- | --- |
| No tree and no error | The container has a width and a height |
| A fetch error | The `src` path is correct and the server serves the file |
| No styles | `style.css` is loaded |
| Text looks small | The container is narrow, so the tree is scaled down |
| Empty buttons | Load a language file, or call `loadMessages("en")` before you mount |
| A parse error | The banner names the line and the fix |

## Technical details

The package exports these entries:

- `@pandaqi/pq-gametrees` — the game tree, the parser and the core.
- `@pandaqi/pq-gametrees/core` — the generic diagram engine, without the game parser.
- `@pandaqi/pq-gametrees/parser` — `parse`, `stringify` and `stringifyChecked` only.
- `@pandaqi/pq-gametrees/auto` — mounts `[data-gametree]` and `<pq-gametree>` on load.
- `@pandaqi/pq-gametrees/editor` — the in-page editor.
- `@pandaqi/pq-gametrees/rulebook` — the pq-rulebook adapter.
- `@pandaqi/pq-gametrees/global` — the ESM build that assigns `globalThis.PQ_GAMETREES`.

The parser never throws on user text.
Every problem becomes a diagnostic with a code, a line and a column.

Current Chrome, Firefox and Safari work.
There is no Internet Explorer support and no polyfill.
The renderer is plain SVG.

## Next steps

- [Write a tree](/guide/syntax): every syntax rule with short examples.
- [Print and export](/guide/print): a usable sheet for the table.
- [Walk mode](/guide/walk): play one path at a time.
- [Languages](/guide/i18n): one tree file per language.
- [API reference](/reference/api): every option and method.
