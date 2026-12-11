# API

## Entries

| Import | What it gives you |
| --- | --- |
| `@pandaqi/pq-gametrees` | `GameTree`, `gameTreePreset`, `parse`, `stringify`, `stringifyChecked` and the core |
| `@pandaqi/pq-gametrees/core` | `Diagram`, the model, layout, renderer, messages, presets; no parser |
| `@pandaqi/pq-gametrees/parser` | `parse`, `stringify`, `stringifyChecked` |
| `@pandaqi/pq-gametrees/auto` | mount `[data-gametree]` and `<pq-gametree>` on load |
| `@pandaqi/pq-gametrees/editor` | `enableEditing`, `Editor`, `EditorPanel`, the pure ops and share helpers |
| `@pandaqi/pq-gametrees/rulebook` | `mountRulebookTrees` |
| `@pandaqi/pq-gametrees/global` | ESM bundle that assigns `globalThis.PQ_GAMETREES` |
| `@pandaqi/pq-gametrees/style.css` | tokens, layout and print styles |

## `new GameTree(element, options)`

`GameTree` accepts every `Diagram` option and adds:

| Option | Type | Meaning |
| --- | --- | --- |
| `text` | string | inline source; mounts without a request |
| `src` | string | file URL, loaded after the first paint |
| `filename` | string | format inference for `text` |
| `format` | `outline` \| `headings` | overrides the front matter |
| `rulebook` | boolean | marks the tree for the rulebook adapter |

`GameTree` methods on top of `Diagram`: `setText(text, options?)`,
`load(textOrSource, options?)`, `loadSource(src, options?)` and `toText(options?)`.
The rule API (`getRule`, `bindRule`, `highlightRule`, `focusNode`) lives on `Diagram`.

## `Diagram` options

| Option | Type | Default |
| --- | --- | --- |
| `doc` | `GraphDoc` | empty |
| `theme` | string | `neutral` |
| `direction` | `down` \| `right` \| `up` \| `left` | `down` |
| `mode` | `read` \| `walk` \| `edit` | `read` |
| `view` | `tree` \| `list` | `tree` |
| `toolbar` | boolean | `true` |
| `settings` | boolean | `true` |
| `locale` | string | `en` |
| `messages` | `Partial<Messages>` | `{}` |
| `motion` | `auto` \| `full` \| `reduced` \| `none` | `auto` |
| `dir` | `ltr` \| `rtl` | page direction |
| `layout` | `Partial<LayoutOptions>` | see below |
| `preset` | `Preset` | none |
| `title` | string | document title |
| `description` | string | SVG description |
| `edgeStyle` | `curve` \| `orthogonal` \| `straight` | `curve` |
| `showStart` | boolean | `true` |
| `measure` | `Measure` | canvas text measure |
| `onNodeClick` | `(node) => void` | none |
| `persist` | boolean | `true` |
| `silentErrors` | boolean | `false` |
| `settingsKey` | string | `src`, else a text hash |
| `height` | string | CSS default |

`layout` options: `engine` (`layered` or `manual` or a `LayoutEngine`), `fontSize`,
`maxNodeWidth`, `rankGap`, `siblingGap`, `padding`, `edgeGap`, `labelGap`, `groupPadding`,
`componentGap`, `strictSeparation` (off by default). Text measurement is the top-level
`measure` option. The display panel writes the same values into `ViewSettings`; a
`strictSeparation` change redraws the tree.

## Getters

`doc`, `diagnostics`, `errors`, `warnings`, `startId`, `direction`, `edgeStyle`,
`layoutResult`, `svg`, `view`, `mode`, `hasWalk`, `zoom`, `settings`, `getSelection()`,
`getDoc()`, `getNodeElement(id)`.

## Methods

| Method | Effect |
| --- | --- |
| `setDoc(doc, diagnostics?)` | replace the document and redraw |
| `setTheme(name)`, `setDirection(dir)`, `setEdgeStyle(style)` | display setting |
| `setMode("read" \| "walk" \| "edit")` | switch mode; the editor calls this |
| `setView("tree" \| "list")` | canvas or outline |
| `setLocale(locale, messages?)`, `setMessages(patch)` | chrome text |
| `setLayoutOptions(patch)` | layout metrics |
| `setSettings(patch)`, `resetSettings()` | display settings, persisted |
| `select(id \| null)` | select a node |
| `fit({ maxScale? })` | fit the tree to the canvas |
| `play(from?)`, `stop()` | walk mode |
| `print()` | print the page with `pq-printing` |
| `downloadSVG()`, `downloadPNG()` | export |
| `setHeight(css)` | set the CSS height |
| `showError(text)`, `showNotice(text, action?)`, `clearError()` | status line |
| `addToolbarButton({ id, label, onClick })` | one extra button; returns a handle |
| `on(name, listener)` | subscribe; returns an unsubscribe function |
| `destroy()` | remove listeners and chrome |

## Events

```ts
const off = tree.on("nodeclick", ({ node }) => console.log(node.id));
const off2 = tree.on("change", ({ doc, diagnostics }) => {});
```

| Event | Payload |
| --- | --- |
| `nodeclick` | `{ node }` |
| `walkstep` | `{ node, edge?, path }` |
| `walkend` | `{ node, path }` |
| `change` | `{ doc, diagnostics }` |
| `render` | `{ doc }`; after every SVG render |
| `settings` | `{ settings }` |
| `ruleclick` | `{ rule, node? }` |

`setDoc` also dispatches a DOM event `pq:doc` on the host with `{ doc, diagnostics }`.

## Editor

```ts
const editor = enableEditing(tree, {
  text?, src?, filename?, format?, storage?, docKey?, onChange?,
});

editor.enable(); editor.disable(); editor.isEnabled;
editor.getText(); editor.getDoc(); editor.select(id); editor.destroy();
```

`enableEditing` enables immediately and adds an Edit/Done toolbar button. Pure operations
(`addNode`, `updateNode`, `removeNode`, `addEdge`, `removeEdge`, `moveNode`, `resizeNode`,
`setStart`, `setMeta`, `setDocFormat`) return a new document and never mutate.

Share helpers: `encodeShare`, `decodeShare`, `readShare`, `hashHasShare`, `hashText`,
`SHARE_HASH_KEY` (`pq-tree`), `SHARE_MAX_LENGTH` (8000).

## Types

`GraphDoc`, `GraphNode`, `GraphEdge`, `NodeId`, `Direction`, `EdgeStyle`, `EdgeDash`,
`Arrow`, `Port`, `Shape`, `Media`, `Diagnostic`, `LayoutEngine`, `LayoutResult`, `NodeBox`,
`Preset`, `DiagramOptions`, `GameTreeOptions`, `Messages`, `EditorOptions`, `EditorHandle`.

`VERSION` is exported from `./core`.

## Errors

`parse` never throws. It returns `E_*` and `W_*` diagnostics with `code`, `severity`,
`message`, `line`, `column` and an optional `nodeId`. `stringifyChecked` adds
`W_FORMAT_FALLBACK` when a headings document is too deep. `downloadPNG` shows a readable
error in the status line when a remote image taints the canvas.
