# Quickstart

This page puts a tree on a web page.
You need a page where you can edit HTML and a script.
It takes about five minutes.

## Try it here

<LiveTree tree="catan-turn" height="470px" />

This is the real Catan turn tree. Click a step, press Play or open Display to try it.

## 1. Install the package

```sh
bun add @pandaqi/pq-rules-aid
```

With npm:

```sh
npm install @pandaqi/pq-rules-aid
```

## 2. Add the stylesheet

Import it once in your app:

```ts
import "@pandaqi/pq-rules-aid/style.css"
```

For plain HTML, link the built file:

```html
<link rel="stylesheet" href="/vendor/pq-rules-aid/style.css" />
```

## 3. Add a container

The tree reads its size from the container.
Give it a height.

```html
<div id="tree" style="height: 560px"></div>
```

## 4. Mount the tree

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"

const tree = new RulesAid(document.querySelector("#tree")!, {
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
const tree = new RulesAid(host, {
  src: "/trees/catan.ruletree",
  filename: "catan.ruletree",
})
```

The extension picks the format:

- `.ruletree` is the outline form.
- `.ruletree.md` is the heading form.

You can force a format when the file has another extension:

```ts
const tree = new RulesAid(host, {
  src: "/trees/flow.md",
  format: "headings",
})
```

Read [Write a tree](/guide/syntax) for the syntax.

## Use the HTML element

Load the auto entry once:

```html
<script type="module" src="/vendor/pq-rules-aid/auto.js"></script>
```

Then write the tree in the page:

```html
<pq-rules-aid theme="pandaqi" height="520px">
  <script type="text/plain">
What do you want to do? @turn
  Roll the dice
  Take one action @act
  </script>
</pq-rules-aid>
```

The `text/plain` block keeps the indentation.
Text placed directly in the element also works.
The HTML parser can remove spaces from direct text.

The element also accepts a file:

```html
<pq-rules-aid src="/trees/catan.ruletree" height="560px"></pq-rules-aid>
```

## Use script tags

For a page without a build step, load the all-in-one code bundle and **one language file**:

```html
<link rel="stylesheet" href="pq-rules-aid/style.css" />
<script src="pq-rules-aid/pq-rules-aid.global.js"></script>
<script src="pq-rules-aid/pq-rules-aid.en.global.js"></script>
<script>
  new PQ_RULES_AID.RulesAid(document.querySelector("#tree"), {
    text: "Start\n  Next\n",
  })
</script>
```

The code bundle has no interface text.
Each language file registers one language.
Use `pq-rules-aid.de.global.js` for German, `pq-rules-aid.fr.global.js` for French, and so on.

Load the language file before you create the tree.
Load more than one if you want the language picker.

Read [Languages](/guide/i18n) for the full list and the lazy module build.

## Common changes

Set the height with an option:

```ts
const tree = new RulesAid(host, { text, height: "min(70vh, 720px)" })
```

Or with CSS:

```css
#tree {
  --pq-tree-height: 640px
}
```

Pick a theme and a direction:

```ts
const tree = new RulesAid(host, {
  text,
  theme: "pandaqi",
  direction: "right",
})
```

- Themes: `pandaqi`, `playful` and `neutral`. Any other name waits for your own CSS block.
- Directions: `down`, `right`, `up` and `left`.

Start with the short view:

```ts
const tree = new RulesAid(host, {
  text,
  brief: true,
  loopbacks: "auto",
})
```

The short view keeps the first choices and tags the hidden branches.
Open the Display settings to switch to the full tree.

Hide the chrome for a small preview:

```ts
const tree = new RulesAid(host, {
  text,
  toolbar: false,
  settings: false,
  persist: false,
})
```

Use another language:

```ts
const tree = new RulesAid(host, { text, locale: "de" })
```

The interface language does not translate the tree text.
Read [Languages](/guide/i18n) for tree files per language.

Turn on voice callouts:

```ts
const tree = new RulesAid(host, { text, voice: true })
```

Read [Walk mode and voice](/guide/walk) for the spoken walkthrough.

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

- `@pandaqi/pq-rules-aid`: the ruletree, the parser and the core.
- `@pandaqi/pq-rules-aid/core`: the generic diagram engine, without the game parser.
- `@pandaqi/pq-rules-aid/parser`: `parse`, `stringify` and `stringifyChecked` only.
- `@pandaqi/pq-rules-aid/auto`: mounts `[data-rules-aid]` and `<pq-rules-aid>` on load.
- `@pandaqi/pq-rules-aid/editor`: the in-page editor.
- `@pandaqi/pq-rules-aid/rulebook`: the pq-rulebook adapter.
- `@pandaqi/pq-rules-aid/global`: the ESM build that assigns `globalThis.PQ_RULES_AID`.

The parser never throws on user text.
Every problem becomes a diagnostic with a code, a line and a column.

Current Chrome, Firefox and Safari work.
There is no Internet Explorer support and no polyfill.
The renderer is plain SVG.

## Next steps

- [Write a tree](/guide/syntax): every syntax rule with short examples.
- [Print and export](/guide/print): a usable sheet for the table.
- [Walk mode and voice](/guide/walk): play one path at a time and speak it aloud.
- [Languages](/guide/i18n): lazy language chunks and one tree file per language.
- [API reference](/reference/api): every option and method.
