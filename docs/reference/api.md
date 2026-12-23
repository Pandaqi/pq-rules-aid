# API

## Entries

| Import | What it gives you |
| --- | --- |
| `@pandaqi/pq-rules-aid` | `RulesAid`, `rulesAidPreset`, `parse`, `stringify`, `stringifyChecked` and the core |
| `@pandaqi/pq-rules-aid/core` | `Diagram`, the model, layout, renderer, messages and preset types. No parser |
| `@pandaqi/pq-rules-aid/parser` | `parse`, `stringify`, `stringifyChecked` |
| `@pandaqi/pq-rules-aid/auto` | Mount `[data-rules-aid]` and `<pq-rules-aid>` on load |
| `@pandaqi/pq-rules-aid/editor` | `enableEditing`, `Editor`, `EditorPanel`, the pure operations and share helpers |
| `@pandaqi/pq-rules-aid/rulebook` | `mountRulebookTrees` |
| `@pandaqi/pq-rules-aid/global` | ESM bundle that assigns `globalThis.PQ_RULES_AID` |
| `@pandaqi/pq-rules-aid/style.css` | Tokens, layout and print styles |

## `new RulesAid(element, options)`

`RulesAid` accepts every `Diagram` option and adds:

| Option | Type | Meaning |
| --- | --- | --- |
| `text` | string | Inline source. Mounts without a request |
| `src` | string | Base file URL. The loader also tries a language variant |
| `filename` | string | Format inference for `text` |
| `format` | `outline` or `headings` | Overrides the front matter |
| `texts` | `Record<string, string>` | Tree text per locale. A `locale` switch picks the entry |
| `rulebook` | boolean | Marks the tree for the rulebook adapter |

Extra methods:

| Method | Effect |
| --- | --- |
| `setText(text, options?)` | Parse text and set the document. Returns the parse result |
| `load(textOrSource, options?)` | Load inline text or a URL |
| `loadSource(src, options?)` | Fetch and parse a file. Returns a promise |
| `toText(options?)` | Canonical text for the current document |

Static helpers: `RulesAid.parse(text, options?)` and `RulesAid.stringify(doc, options?)`.

The rule API (`getRule`, `bindRule`, `highlightRule`, `focusNode`) lives on `Diagram`.

## `Diagram` options

| Option | Type | Default |
| --- | --- | --- |
| `doc` | `GraphDoc` | empty |
| `theme` | string | `pandaqi` |
| `direction` | `down`, `right`, `up`, `left` | `down` |
| `mode` | `read`, `walk`, `edit` | `read` |
| `view` | `tree`, `list` | `tree` |
| `toolbar` | boolean | `true` |
| `settings` | boolean | `true` |
| `locale` | string | page or browser language, else `en` |
| `locales` | string[] | every shipped locale |
| `messages` | `Partial<Messages>` | `{}` |
| `brief` | boolean | `false` |
| `loopbacks` | `auto`, `full` | `auto` in a ruletree, `full` in a plain diagram |
| `motion` | `auto`, `full`, `reduced`, `none` | `auto` |
| `voice` | boolean | `false` |
| `dir` | `ltr`, `rtl` | page direction |
| `layout` | `Partial<LayoutOptions>` | theme tokens |
| `preset` | `Preset` | none |
| `title` | string | document title |
| `description` | string | SVG description |
| `edgeStyle` | `curve`, `orthogonal`, `straight` | `curve` |
| `showStart` | boolean | `true` |
| `measure` | `Measure` | canvas text measure |
| `onNodeClick` | `(node) => void` | none |
| `step` | `NodeId` | none. Open this step on the first real document |
| `linkForNode` | `(id) => string` | none. Adds a copy-link button to the detail card |
| `persist` | boolean | `true` |
| `silentErrors` | boolean | `false` |
| `settingsKey` | string | `src`, else a text hash |
| `height` | string | CSS default |

`layout` accepts:

- `engine`: `layered`, `manual` or a `LayoutEngine`.
- Sizes: `fontSize`, `minNodeWidth`, `maxNodeWidth`.
- Spacing: `rankGap`, `siblingGap`, `padding`, `groupPadding`, `edgeGap`, `labelGap`, `mediaGap`, `componentGap`.
- Type and edges: `edgeStyle`, `fontFamily`, `fontWeight`, `lineHeight`.
- Padding: `padX` and `padY`.

Text measurement is the top-level `measure` option. The display panel writes the same values into `ViewSettings`.

## Getters

`doc`, `diagnostics`, `errors`, `warnings`, `startId`, `direction`, `edgeStyle`,
`layoutResult`, `svg`, `view`, `mode`, `hasWalk`, `zoom`, `settings`, `voice`,
`getSelection()`, `getDoc()`, `getNodeElement(id)`.

## Methods

| Method | Effect |
| --- | --- |
| `setDoc(doc, diagnostics?, keepView?)` | Replace the document and redraw. `keepView` keeps zoom, pan and selection |
| `setTheme(name)`, `setDirection(dir)`, `setEdgeStyle(style)` | Change one display setting |
| `setMode("read" or "walk" or "edit")` | Switch mode. The editor calls this |
| `setView("tree" or "list")` | Show the canvas or the outline |
| `setLocale(locale, messages?)`, `setMessages(patch)` | Change chrome text. A lazy table loads with it |
| `setBrief(brief)` | Show or hide the short view |
| `setDetail("brief", "medium" or "full")`, `detail` | Choose how much of a large tree is shown |
| `expandStep(id)` | Open the hidden steps behind one step |
| `setLayoutOptions(patch)` | Change layout metrics |
| `setSettings(patch)`, `resetSettings()` | Change display settings. They persist |
| `setVoice(enabled)` | Turn spoken walk callouts on or off |
| `select(id or null)` | Select a node |
| `openStep(id)` | Select a step from a link. A hidden step opens the full tree |
| `fit({ maxScale?, minScale? })` | Fit the tree to the canvas |
| `play(from?)`, `stop()` | Walk mode |
| `print()` | Print the page with `pq-printing` |
| `downloadSVG()`, `downloadPNG()` | Export |
| `setHeight(css)` | Set the CSS height |
| `setToolbarVisible(visible)`, `setSettingsVisible(visible)` | Hide the chrome |
| `showError(text)`, `showNotice(text, action?)`, `clearError()` | Status line |
| `addToolbarButton({ id, label, onClick })` | Add one button. Returns a handle |
| `on(name, listener)` | Subscribe. Returns an unsubscribe function |
| `destroy()` | Remove listeners and chrome |

## Voice callouts

- Set `voice: true` to start with spoken walk callouts.
- Call `tree.setVoice(true)` or `tree.setVoice(false)` to change it at runtime.
- Read `tree.voice` to get the current setting.
- The toolbar shows a voice button only when the browser provides the Web Speech API.
- In walk mode the tree speaks the current step, its note and its choices.
- Speech uses the active interface locale.
- The setting persists with the other view settings when `persist` is true.
- Stopping a walk, changing the language, or destroying the tree cancels speech.

## Languages

No language is in the main bundle. Each table, English included, is a lazy chunk. There are fourteen shipped interface languages.

| Function | Effect |
| --- | --- |
| `loadMessages(locale)` | Load one table. An unknown code loads the fallback |
| `getMessages(locale)` | The loaded table, or an empty table while it loads |
| `registerMessages(table)` | Add a table the host already has |
| `resolveLocale(code)` | A shipped code, or the fallback |
| `preferLocale(hints)` | The first shipped language in a list, else the fallback |
| `matchLocale(hint)` | A shipped code, or `""` |
| `fallbackLocale()` | English when it exists, else the first registered language |
| `localeName(code)` | The native name, without loading the table |
| `formatDiagnostic(diagnostic, messages)` | The localized sentence for a diagnostic |

```ts
import { loadMessages, resolveLocale, LOCALES, localeName } from "@pandaqi/pq-rules-aid"

await loadMessages("de")
LOCALES // ["en", "de", ...]
resolveLocale("de-CH") // "de"
localeName("de") // "Deutsch"
```

`LOCALES`, `localeInfo` and `localeName` describe the shipped set without loading a table. The tree loads its table in the background after the first render. Call `loadMessages` before you mount the tree to avoid the short empty state.

With a script tag, `pq-rules-aid.global.js` has code only. Load `pq-rules-aid.<code>.global.js` for each language, before you create the tree. The [language guide](/guide/i18n) covers the data files and the script build.

## Events

```ts
const off = tree.on("nodeclick", ({ node }) => console.log(node.id))
const offChange = tree.on("change", ({ doc, diagnostics }) => {})
```

| Event | Payload |
| --- | --- |
| `nodeclick` | `{ node }` |
| `select` | `{ node }`, or `{ node: null }` when the selection clears |
| `walkstep` | `{ node, edge?, path }` |
| `walkend` | `{ node, path }` |
| `change` | `{ doc, diagnostics }` |
| `render` | `{ doc }`. After every SVG render |
| `settings` | `{ settings }` |
| `messages` | `{ messages }`. After a language table arrives or a patch changes |
| `ruleclick` | `{ rule, node? }` |

`setDoc` also sends a DOM event `pq:doc` on the host with `{ doc, diagnostics }`.

## Step links

A host can link to one step. The tree selects it, opens the full tree when the short view hides it, and centres it.

```ts
const link = (id: string) => `${location.origin}${location.pathname}?step=${id}`

const tree = new RulesAid(host, {
  text,
  step: new URLSearchParams(location.search).get("step") ?? undefined,
  linkForNode: link,
})

tree.on("select", ({ node }) => {
  const url = new URL(location.href)
  if (node) url.searchParams.set("step", node.id)
  else url.searchParams.delete("step")
  history.replaceState(null, "", url)
})
```

With `linkForNode`, the detail card shows a copy-link button. `openStep(id)` does the same from code. Use it on a `popstate` event, for example.

## Editor

```ts
const editor = enableEditing(tree, {
  text, src, filename, format, storage, docKey, onChange,
})

editor.enable()
editor.disable()
editor.isEnabled
editor.getText()
editor.getDoc()
editor.select(id)
editor.destroy()
```

`enableEditing` enables the editor immediately and adds an Edit or Done button.

Pure operations return a new document and never change the input:

- Node operations: `addNode`, `updateNode`, `removeNode`, `moveNode`, `resizeNode`.
- Edge operations: `addEdge`, `removeEdge`.
- Other operations: `setStart`, `setMeta`, `setDocFormat`.

Share helpers: `encodeShare`, `decodeShare`, `readShare`, `hashHasShare`, `hashText`, `SHARE_HASH_KEY` (`pq-tree`) and `SHARE_MAX_LENGTH` (8000).

## Rulebook

```ts
import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook"

mountRulebookTrees({ api, follow: true, autoBind: true, onError })
```

See [pq-rulebook and pandaqi.com](/guide/pandaqi) for the full setup.

## Auto mount

```ts
import { mountAll } from "@pandaqi/pq-rules-aid/auto"

mountAll(root?, { onError, force, tree })
```

`mountAll` scans `[data-rules-aid]` and `<pq-rules-aid>` once. It skips `pre`, `code`, `[data-rules-aid-skip]` and, unless `force` is true, `#rulebook-content` and `.rulebook-shell`.

## Types

- Graph types: `GraphDoc`, `GraphNode`, `GraphEdge`, `NodeId`, `Direction`, `EdgeStyle`, `EdgeDash`, `Arrow`, `Port`, `Shape`, `Media`.
- Diagnostics and layout: `Diagnostic`, `LayoutEngine`, `LayoutResult`, `NodeBox`.
- Options and presets: `Preset`, `PresetDefaults`, `DiagramOptions`, `RulesAidOptions`, `ViewSettings`, `DetailLevel`, `LoopbackStyle`, `Messages`, `EditorOptions`, `EditorHandle`, `RulebookOptions`, `LocaleInfo`.
- Locale helpers: `fallbackLocale`, `formatDiagnostic`, `formatMessage`, `getMessages`, `isMessagesLoaded`, `loadMessages`, `localeInfo`, `localeName`, `LOCALES`, `matchLocale`, `mergeMessages`, `messages`, `preferLocale`, `registerMessages`, `resolveLocale`, `translate`.

`VERSION` is exported from `./core`.

## Errors

`parse` never throws on user text. It returns `E_*` and `W_*` diagnostics with `code`, `severity`, `params`, `line`, `column` and an optional `nodeId`.

Diagnostics hold no language. Call `formatDiagnostic(diagnostic, messages)` to get a sentence in the loaded interface language.

`stringifyChecked` adds `W_FORMAT_FALLBACK` when a headings document is too deep. `downloadPNG` shows a readable error in the status line when a remote image blocks the canvas.
