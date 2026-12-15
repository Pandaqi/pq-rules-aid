# M5 — Rulebook and page integration

> **Status:** done in this repo. One real Pandaqi-Studio rulebook still needs the site-side steps in [the pandaqi guide](../guide/pandaqi.md).

**Goal:** put a tree on any web page with one link and one script, and bind it to pq-rulebook — including Pandaqi-Studio's Hugo Markdown rulebooks — so the rules and the tree move together.

**Time:** half a day. **Depends on:** [M4](04-interaction.md). **Unlocks:** [M6](06-editor.md) (rulebook section IDs), [M7](07-gallery.md).

Part of the [roadmap](../../ROADMAP.md).

## Three ways to mount

### 1. Plain HTML

```html
<link rel="stylesheet" href="https://unpkg.com/@pandaqi/pq-rules-aid/dist/style.css">
<script type="module">
  import { mountAll } from "https://unpkg.com/@pandaqi/pq-rules-aid/dist/auto.js";
  mountAll();
</script>

<div data-rules-aid data-src="/trees/catan.ruletree" data-theme="pandaqi"
     style="height: 560px"></div>
```

The global build is also available for pages without modules:

```html
<script src="https://unpkg.com/@pandaqi/pq-rules-aid/dist/pq-rules-aid.global.js"></script>
<script>PQ_RULES_AID.mountAll();</script>
```

### 2. Custom element

```html
<pq-rules-aid src="/trees/catan.ruletree" theme="pandaqi" height="560px"></pq-rules-aid>
```

Attributes: `src`, `theme`, `direction`, `mode` (`read` or `walk`), `view` (`tree` or `list`),
`height`, `toolbar="false"`, `settings="false"`, `locale`, `motion`, `format` (`outline` or
`headings`; normally inferred from the file), and `rulebook` for the adapter's scoped mount.
Changing `theme`, `direction` or `locale` updates in place. Changing `src` reloads. Removing the
element destroys the instance.

Inline text: a child `<script type="text/plain">` with the tree content. Do not put the text
directly in the element: indentation is easy to lose in HTML editors.

```html
<pq-rules-aid theme="pandaqi">
  <script type="text/plain">
---
title: A tiny turn
---
Start
  Do the thing
  </script>
</pq-rules-aid>
```

### 3. Programmatic

```js
import { RulesAid } from "@pandaqi/pq-rules-aid";
const tree = new RulesAid(document.querySelector("#tree"), {
  text: source,
  theme: "pandaqi",
  mode: "walk"
});

// Generic diagram, no game parser:
import { Diagram } from "@pandaqi/pq-rules-aid/core";
const diagram = new Diagram(el, { doc });
```

`src/auto.ts` scans `[data-rules-aid]` and `<pq-rules-aid>` on DOMContentLoaded. It skips elements
inside `pre`/`code`, elements with `data-rules-aid-skip`, and everything inside `#rulebook-content`
or `.rulebook-shell`. The rulebook adapter is the only owner inside a rulebook. It calls
`mountAll(api.node, { force: true })`; `force` bypasses the skip only for that scoped root. Normal
page code never sets it. Add `auto` when you want zero JS on the page.

Errors: a failed fetch or a parse with errors shows an inline message box with the URL and the first
three diagnostics. The page never shows a blank hole. Add `data-silent-errors` to log to the console
instead.

## pq-rulebook adapter

pq-rulebook has a documented global API. Use only this surface:

- `window.PQRulebook.active`, `.all()`, `.get(idOrNode)`.
- `api.node` — the `<article>` that holds the rulebook.
- `api.shell` — wrapper with toolbar and TOC.
- `api.getSections()` — every section; each `RulebookSection` has `.headingNode` and `.node`.
- `api.getSection(id)` — one `RulebookSection` or `null`.

The rendered DOM gives us the rest (checked against `src/sections.ts` in pq-rulebook):

- Each section wrapper is `.rulebook-section[data-section-id]`.
- Its header is `.rulebook-section-header[data-section-id][aria-expanded]`.
- Clicking a header folds or unfolds the section. This is the supported interaction.
- Heading IDs are slugs of the heading text (`Gameplay` → `gameplay`), made unique with `-2`.

### Binding

Give a tree node a rule link in the tree file:

```ruletree
Take one action @act {rule: gameplay}
```

Or, with `autoBind: true`, a node whose ID equals a section ID (`## gameplay: ...`) binds without
the attribute. This is opt-in because a coincidental `turn` section should not silently link.

The adapter maps both directions:

| Action | Result |
| --- | --- |
| Click a tree node with `rule` | Unfold every folded ancestor section, scroll the heading into view, flash it. Select the node at the same time. |
| Click a rulebook header | Find every node whose `rule` equals the section ID, mark it `is-rulebook-active` for two seconds. With `follow` on, pan the tree to the node. |
| Page loads with `#gameplay` in the URL | Highlight the matching node after mount. |

To unfold: walk up from `section.node` to `api.node`. For each `.rulebook-section` ancestor, click
its direct header if `aria-expanded` is `"false"`. Wait one frame, then scroll. Use
`scrollIntoView({ block: "center" })`, and `behavior: "auto"` under `prefers-reduced-motion`.

Do not modify the rulebook DOM beyond adding and removing our own classes. Do not change heading
IDs. Do not call `foldSections()` on load: that is the reader's choice.

### Mounting inside the rulebook

```html
<div id="rulebook-content">
  <h2>Gameplay</h2>
  <p>...</p>

  <aside class="sidebar">
    <div data-rules-aid="catan" data-src="/trees/catan.ruletree"
         data-rules-aid-rulebook data-rules-aid-follow></div>
  </aside>
</div>

<script type="module">
  import { loadRulebook } from "@pandaqi/pq-rulebook";
  import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook";

  loadRulebook({
    onReady: (api) => mountRulebookTrees({ api, autoBind: true })
  });
</script>
```

**How pq-rulebook builds (verified).** `loadRulebook()` waits for the window `load` event (or runs
at once if the document is already complete). It then builds the sections, replaces the source
content with the built tree (`node.replaceChildren`), and calls `params.onReady(api)`. So:

- Mount from `onReady`, never the next line. If the document is already complete, `onReady` can run
  synchronously inside `loadRulebook()`; if not, it runs later. The next line is too early or
  redundant, depending on timing.
- The source placeholder is replaced, not duplicated. Mount only inside `api.node`, never inside the
  source `#rulebook-content`.
- `auto` must skip `#rulebook-content` and `.rulebook-shell`. This adapter is the only owner of
  trees inside a rulebook.
- There must be exactly **one** `loadRulebook()` call per page. Add `onReady` to the call the page
  already has; do not add a second loader.

Mount every `[data-rules-aid]` **and** `<pq-rules-aid>` inside `api.node` once, using
`mountAll(api.node, { force: true })`, mark `data-mounted`, and return the instances. The Hugo
shortcode emits `<pq-rules-aid>`, so querying only `[data-rules-aid]` would render nothing. Do not
fall back to `document`: a tree outside the rulebook is a normal page embed and does not need this
adapter.

`mountRulebookTrees(options)`:

```ts
interface RulebookOptions {
  api?: RulebookAPI;       // default: PQRulebook.active
  root?: ParentNode;       // default: api.node
  follow?: boolean;        // default: false; true for a sidebar
  autoBind?: boolean;      // default: false; bind node ID == section ID
  onError?: (error: Error) => void;
}
```

- Feature-detect. If `window.PQRulebook` is missing, return an empty array and log nothing. A page
  without a rulebook must not get console errors.
- No dependency on `@pandaqi/pq-rulebook` in `package.json`. Types are a small local interface.
  Update it only when pq-rulebook's documented API changes.
- Keep every selector in one file, `src/rulebook/selectors.ts`. A pq-rulebook DOM change is then a
  one-file fix.

### Editor synergy

When a rulebook is present, the editor's `rule` field offers a datalist from `api.getSections()`
(each section's `.headingNode.id` and heading text). If the method is missing, fall back to the
`.rulebook-section-header[data-section-id]` elements inside `api.node`. Users pick a section instead
of typing a slug. This is the tight integration that makes both frameworks better together.

## Pandaqi-Studio and Hugo Markdown

Pandaqi-Studio's rulebooks are Hugo pages at `content/<game>/rules/_index.md`, type `rules`. The
theme's `rules/list.html` wraps the rendered Markdown in `<article id="rulebook-content">`. Hugo
shortcodes and Markdown become ordinary HTML inside that article. pq-rulebook then replaces the
article's children with its section tree and calls `onReady`. **The binding therefore works exactly
as on a plain HTML page**: the tree placeholder is part of the rendered HTML, and the adapter mounts
it after pq-rulebook is ready. The source being Markdown instead of HTML changes nothing.

There is one Hugo-specific rule: **do not use `.ruletree.md` as a page resource inside `content/`.**
Hugo treats any `.md` file as a page, not a resource. Use `.ruletree` in the page bundle and put
`format: headings` in its front matter when you want the heading syntax. `.ruletree.md` is fine in
`assets/`, `static/`, the gallery, and standalone downloads.

### The shortcode

Ship it at `hugo/_shortcodes/ruletree.html`, mounted into the site's `layouts` (see below):

```go-html-template
{{- $src := .Get "src" -}}
{{- if not $src -}}
  {{- errorf "ruletree: the src parameter is required (%s)" .Page.RelPermalink -}}
{{- end -}}
{{- $res := .Page.Resources.GetMatch $src -}}
{{- if not $res -}}
  {{- $res = resources.Get (printf "trees/%s" $src) -}}
{{- end -}}
{{- $theme := .Get "theme" -}}
{{- $direction := .Get "direction" -}}
{{- $url := $src | relURL -}}
{{- with $res }}{{ $url = .RelPermalink }}{{ end -}}
<pq-rules-aid src="{{ $url }}"
  {{- with $theme }} theme="{{ . }}"{{ end }}
  {{- with $direction }} direction="{{ . }}"{{ end }}></pq-rules-aid>
```

The shortcode does not default `theme` or `direction`; an explicit parameter wins, otherwise the
file's front matter or the component default decides. This is what lets a `direction: right` flow
in the same rulebook keep its direction.

Use it in the rulebook Markdown:

```markdown
## Gameplay

{{< ruletree src="turn.ruletree" >}}
```

Three places a tree can live:

| Place | Path | Resolution |
| --- | --- | --- |
| Page bundle (recommended for a game) | `content/<game>/rules/turn.ruletree` | `.Page.Resources.GetMatch "turn.ruletree"` |
| Site assets (shared trees) | `assets/trees/turn.ruletree` | `resources.Get "trees/turn.ruletree"` |
| Static (no Hugo processing) | `static/trees/turn.ruletree` | the fallback `relURL` path |

For a page bundle, the section page's `.Resources` must contain the file. If a branch bundle does
not expose it in your Hugo version, use `assets/trees` for that tree; the shortcode resolves it
there. Do not guess: run `hugo --debug` and check the generated `src` attribute.

### Mounts and assets

Add the package to `pandaqi-studio/package.json`:

```json
"@pandaqi/pq-rules-aid": "^1.0.0"
```

Add two mounts to `pandaqi-studio/config.toml`. The layouts mount makes the shortcode and partial
available; the assets mount publishes the CSS and the auto entry through Hugo's asset pipeline.

```toml
[[module.mounts]]
  source = "node_modules/@pandaqi/pq-rules-aid/dist/hugo"
  target = "layouts"

[[module.mounts]]
  source = "node_modules/@pandaqi/pq-rules-aid/dist"
  target = "assets/lib/pq-rules-aid"
```

The package's `hugo/` folder contains `_shortcodes/ruletree.html` and
`_partials/pq-rules-aid-assets.html` at its root, so the `layouts` target is correct.

`hugo/_partials/pq-rules-aid-assets.html`:

```go-html-template
{{- with resources.Get "lib/pq-rules-aid/style.css" }}
  <link rel="stylesheet" href="{{ .RelPermalink }}">
{{- end }}
{{- with resources.Get "lib/pq-rules-aid/auto.js" }}
  {{- $opts := dict "target" "es2019" "format" "esm" "minify" (not hugo.IsDevelopment) -}}
  {{- $js := . | js.Build $opts -}}
  <script type="module" src="{{ $js.RelPermalink }}"></script>
{{- end }}
```

Add it to `themes/pandaqi-woodland/layouts/rules/list.html` in the `head` block. `head_extra`
already carries `func/load-page-styles.html`, so append rather than replace it:

```go-html-template
{{ partial "head-minimal.html" (dict
     "context" .
     "extra" $paged_config
     "head_extra" (printf "%s%s"
       (partial "func/load-page-styles.html" .)
       (partial "pq-rules-aid-assets.html" .))) }}
```

Gate it on `enableRulesJS` (and, if you add one, a `ruletrees: true` page param). The CSS belongs in
the head to avoid a flash of unstyled tree; the module is deferred, so one partial in the head is
fine. Do not include it on every page of the site; only pages that can contain a tree.

The `auto.js` entry is loaded on rulebook pages too, but it skips `#rulebook-content`; the adapter
mounts the tree. On a non-rulebook page, `auto.js` mounts normally.

### The one-line loader change

`pandaqi-studio/assets/lib/rulebook-default.ts` is the default rulebook entry
(`func/load-assets.html` builds it when a rulebook page has no custom game entry). Change it to:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook";
import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook";

loadRulebook({
  onReady: (api) => mountRulebookTrees({ api, autoBind: true })
});
```

Rulebook pages with their own `assets/games/<game>/...ts` entry call `loadRulebook` themselves. Add
the same `onReady` line there; do not load a second rulebook. If several entries repeat it, add a
tiny local wrapper in the site's `assets/lib` — not a new package dependency.

The adapter's import is bundled by the site's existing `js.Build` step, which already targets
`es2019`. The package's syntax must therefore build at that target; Bun's output is lowered by
esbuild. The tree's runtime features (`ResizeObserver`, `PointerEvent`, `matchMedia`) are supported
by every target browser; there is no IE fallback.

### Why the Markdown question has a happy answer

The chain is:

1. Hugo renders `_index.md`, including `{{< ruletree >}}`, into HTML inside `#rulebook-content`.
2. pq-rulebook reads that HTML, builds sections, and replaces the article's children. The
   `<pq-rules-aid>` element is preserved because it is not a heading or a section wrapper.
3. `onReady(api)` runs. The adapter queries `api.node`, finds the element, and mounts it.
4. The tree's `rule` attributes and the section IDs refer to the same rendered headings, so the
   two-way highlight works.

The only failure modes are a missing asset (the shortcode reports it), a second `loadRulebook()`
call (do not add one), and mounting too early (use `onReady`, not the next line).

## Migrating the old `pq-trees` module

Pandaqi-Studio already has `assets/lib/pq-trees/`: a Canvas tree with a `decisionNodeTree.ts`
renderer, fixed `#999999` boxes, Helvetica, a `label =` parser, one root, one direction, and no
themes, zoom, images or print CSS. It is the small-and-rigid version this project replaces.

Do not extend it. In M5 or a follow-up patch:

- [ ] Find every import: `grep -rn "pq-trees" pandaqi-studio/assets pandaqi-studio/themes`.
- [ ] Convert the data to `.ruletree` (or `.ruletree` with `format: headings` if the author prefers).
- [ ] Replace the `<canvas>` host with `<pq-rules-aid>` and the `pandaqi` theme.
- [ ] Compare the new rendering with the old page; keep the old module until the new page is live.
- [ ] Delete the old module only when no page imports it.

The new package's name avoids the CS "PQ tree" confusion and the existing folder. The old module is
a lesson, not a dependency.

## Demo

`examples/rulebook.html`:

- A short rulebook with three sections (Setup, Gameplay, Scoring) inside `#rulebook-content`.
- A four-node tree with `rule:` links to those sections, plus one `autoBind` node.
- pq-rulebook loaded from unpkg (its documented global build), then our adapter through
  `loadRulebook({ onReady })`.
- One inline tree and one sidebar tree.
- The `pandaqi` theme with the Pandaqi tokens, and a `neutral` tree beside it for comparison.

Playwright test: load the demo (use a local DOM fixture if the CDN is unavailable), click a tree
node, assert the target header is visible and `aria-expanded="true"`; click another header, assert
the node gets `is-rulebook-active`.

Manual check: put one real Pandaqi-Studio rulebook page together with its tree for 10 minutes. Fix
what feels wrong; this is the actual product.

## Steps

- [ ] Write `src/element/rules-aid.ts`: attributes, `src` fetch, format inference, loading and error
      states, connected/disconnected lifecycle, `data-mounted` guard.
- [ ] Write `src/auto.ts` and `src/global.ts`; add the rulebook skip list.
- [ ] Write the rulebook adapter, selector module and `autoBind`.
- [ ] Write the Hugo shortcode and assets partial; copy them into `dist/hugo/`.
- [ ] Add the demo and the DOM fixture.
- [ ] Check the `onReady` timing on a real page. Mount only inside `api.node`; never mount the
      source content.
- [ ] Patch `rulebook-default.ts` (or the site's local wrapper) and build one real rulebook page.
- [ ] Compare the tree with the old `pq-trees` page; plan the migration.
- [ ] Document the snippet and the Hugo mounts in the README (M9 expands it).

## Tests

- Fetch failure shows the error box with the URL; no uncaught rejection.
- Inline `<script type="text/plain">` source mounts without a network request.
- `<pq-rules-aid>` upgrades, mounts once, and destroys on removal.
- `mountAll()` is idempotent: running it twice does not double-mount.
- Format inference: `.ruletree.md` parses as headings; `.ruletree` with `format: headings` does too;
  an unknown extension defaults to outline.
- Adapter with no `PQRulebook`: returns `[]`, no errors.
- Adapter fixture: node click unfolds the section; header click marks the node; `#hash` highlights.
- In the deferred case, calling the adapter before `onReady` returns `[]`; when the document is
  already complete, `onReady` runs synchronously. The source content is never mounted.
- `autoBind: true` links a matching ID; `autoBind: false` does not.
- `follow: true` pans to the node; `follow: false` does not change the transform.
- The Hugo shortcode resolves a page-bundle `.ruletree` and an `assets/trees` file; a missing
  `src` parameter fails the build. A missing resource falls back to the static URL, and the element
  shows a fetch error naming it.
- A Hugo build of the fixture page has one `<pq-rules-aid>`; the adapter mounts it inside `api.node`
  exactly once. The fixture also covers a `[data-rules-aid]` element and a shortcode element that
  must not be double-mounted.
- axe on the demo: no serious or critical issues.
- Bundle check: record the core IIFE size. Target 30 KB gzipped; report it, do not fail the build.

## Cut line

- No scroll-spy that highlights a node on every scroll. Click-based sync is enough.
- No automatic section-to-node mapping by text. `autoBind` matches IDs only, and is opt-in.
- No changes to pq-rulebook in v1. If the public API is missing something, add a note for a later
  patch in that repo.
- No iframes, no web workers, no shadow DOM.
- No auto-mount inside shadow roots.
- No inline Hugo source mode; `src` keeps the shortcode small. The custom element still supports
  inline text for hand-written pages.
- No second `loadRulebook()` call, ever.

## Done when

- One `<link>` and one `<script>` put a working, themed, walkable tree on a plain page.
- A real pq-rulebook page opens sections from the tree and highlights nodes from the headers.
- A real Pandaqi-Studio Hugo rulebook renders a tree from a page-bundle `.ruletree` with the
  `pandaqi` theme.
- Both directions work after the rulebook has been folded and unfolded a few times.
- No pq-rulebook dependency is added to the package.
- The old `pq-trees` module has a written migration path, and no new code extends it.
