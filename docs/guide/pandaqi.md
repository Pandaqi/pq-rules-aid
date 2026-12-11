# pq-rulebook and pandaqi.com

This page explains how to put a tree inside a Pandaqi rulebook.
It covers the exact files to change and the order to change them.

The short version:

1. Load pq-rulebook with `onReady`.
2. Mount the tree from `onReady`.
3. Put the tree inside the rulebook article.
4. Link tree nodes to section IDs.

## How the two fit together

pq-rulebook turns a Markdown article into foldable sections.
It replaces the article content when it builds.
The tree must mount after that step.

The adapter does the rest.
It finds every tree inside the rulebook.
It connects a node click to a section.
It connects a header click to a node.

The adapter does not depend on pq-rulebook at runtime.
It uses the public API and the section classes.

## Files you touch

| File | What changes |
| --- | --- |
| `pandaqi-studio/package.json` | Add `@pandaqi/pq-gametrees` |
| `pandaqi-studio/config.toml` | Add two Hugo module mounts |
| `themes/pandaqi-woodland/layouts/rules/list.html` | Load the tree assets on rules pages |
| `assets/lib/rulebook-default.ts` | Add the `onReady` adapter call |
| `content/<game>/rules/_index.md` | Add the shortcode |
| `content/<game>/rules/<name>.gametree` | The tree itself |

Paths differ by theme version.
Check the names in your site before you edit.

## Step 1: install the package

Add the package to the site:

```sh
cd pandaqi-studio
bun add @pandaqi/pq-gametrees
```

The site already uses `@pandaqi/pq-rulebook`.
Both packages stay framework-free.

## Step 2: mount the package in Hugo

Add two mounts to `config.toml`.

```toml
[[module.mounts]]
  source = "node_modules/@pandaqi/pq-gametrees/dist/hugo"
  target = "layouts"

[[module.mounts]]
  source = "node_modules/@pandaqi/pq-gametrees/dist"
  target = "assets/lib/pq-gametrees"
```

The first mount provides the shortcode.
The second mount provides the CSS, the auto entry and the other files.
The shortcode accepts `src`, `theme`, `direction`, `height`, `toolbar`, `locale`, `brief` and `loopbacks`.
It uses the page language when `locale` is absent.

Put these mounts in the site's existing mount list.
A mount for `layouts` or `assets` replaces Hugo's default mount for that folder.
If the config has no mount list yet, add the default `layouts` and `assets` mounts too.

## Step 3: load the assets on rules pages

The package has a partial for this:

```
dist/hugo/_partials/pq-gametrees-assets.html
```

Include it in the rules page head, next to the rulebook styles:

```text
{{ partial "head-minimal.html" (dict
     "context" .
     "extra" $paged_config
     "head_extra" (printf "%s%s"
       (partial "func/load-page-styles.html" .)
       (partial "pq-gametrees-assets.html" .))) }}
```

The partial adds two things:

- `style.css`, so the tree is styled before it mounts.
- `auto.js`, which defines the element and mounts normal page embeds.

The auto entry skips `#rulebook-content` and `.rulebook-shell`.
The adapter is the only owner inside a rulebook.
There is no double mount.

## Step 4: one loader change

The default loader is:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"

loadRulebook()
```

Change it to:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"
import { mountRulebookTrees } from "@pandaqi/pq-gametrees/rulebook"

loadRulebook({
  onReady: (api) => {
    mountRulebookTrees({ api, autoBind: true, follow: true })
  },
})
```

This is the whole integration.
The adapter runs after pq-rulebook has built the sections.

`autoBind: true` links a node to a section when their IDs match.
`follow: true` pans the tree when a reader clicks a heading.
Set `follow: false` if the tree is not in a sidebar.

### Pages with their own loader

Some game pages have a page-specific script that calls `loadRulebook` itself.
Add the same `onReady` line there.
Do not add a second `loadRulebook` call.

If several pages repeat the code, add one small wrapper in `assets/lib`:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"
import { mountRulebookTrees } from "@pandaqi/pq-gametrees/rulebook"

type RulebookParams = NonNullable<Parameters<typeof loadRulebook>[0]>

export function loadRulebookWithTrees(params: RulebookParams = {}) {
  loadRulebook({
    ...params,
    onReady: (api) => {
      params.onReady?.(api)
      mountRulebookTrees({ api, autoBind: true, follow: true })
    },
  })
}
```

Then import `loadRulebookWithTrees` instead of `loadRulebook`.
This keeps one loader per page.

## Step 5: add a tree to a page

Put the tree file in the page bundle:

```
content/catan/rules/
  _index.md
  turn.gametree
```

Use `.gametree`, not `.gametree.md`.
Hugo treats `.md` files in `content/` as pages, not bundle resources.
For the heading syntax, set `format: headings` in the file:

```text
---
title: Catan: one turn
format: headings
start: turn
theme: pandaqi
---

# turn: What do you want to do?
## action: Take one action
```

Then add the shortcode in `_index.md`:

```markdown
## Gameplay

{{< gametree src="turn.gametree" >}}
```

The shortcode tries the page bundle first.
Then it tries `assets/trees/`.
Then it falls back to a normal URL.

Pass `theme`, `direction`, `height` or `toolbar` only when you want to override the file:

```markdown
{{< gametree src="turn.gametree" direction="right" height="520px" >}}
```

A Dutch page loads the Dutch tree when the file exists:

```text
content/catan/rules/
  _index.md
  turn.gametree
  turn.nl.gametree
```

The shortcode uses the page language by default.
Pass `locale="nl"` only when the tree language differs from the page.
Read [Languages](/guide/i18n) for the full model.

A short rulebook tree:

```markdown
{{< gametree src="turn.gametree" brief="true" loopbacks="auto" >}}
```

The short view keeps the first level.
The reader opens the full tree in Display settings.

The tree is 560px tall by default.
Set `height` on the shortcode or `--pq-tree-height` in CSS to change it.

## Step 6: link nodes to sections

Give a node a `rule` attribute:

```text
What do you want to do? @turn
  Take one action @act {rule: gameplay}
```

The value is the section ID.
pq-rulebook makes the ID from the heading text.
`## Gameplay` becomes `gameplay`.
A duplicate becomes `gameplay-2`.

To see the real IDs, open the page and run this in the console:

```js
PQRulebook.active.getSections().map((section) => section.id)
```

Use those exact strings.

You can also rely on matching IDs:

```text
Gameplay @gameplay
  Take one action
```

With `autoBind: true`, the node binds to the `gameplay` section without a `rule` attribute.
Keep `autoBind` off when your node IDs are just normal words.

## Step 7: test it

1. Open a rules page with a tree.
2. The tree should appear inside the article.
3. Click a tree node. Its section should open and flash.
4. Fold that section. Click the node again. The section should open.
5. Click the section header. The matching node should flash and the tree should pan to it.
6. Open the page with `#gameplay` in the URL. The node should highlight after load.

If the tree is missing, check the browser console first.
The adapter reports mount errors through `onError` when you pass it.

## How it works

The order matters:

1. Hugo renders the Markdown and the shortcode into HTML.
2. pq-rulebook reads `#rulebook-content`, builds sections and replaces the article content.
3. pq-rulebook calls `onReady(api)`.
4. The adapter scans `api.node` for `pq-gametree` and `[data-gametree]`.
5. Each tree mounts and records its rule bindings.
6. A header click reads `data-section-id` and flashes the matching nodes.
7. A node click reads the node `rule` and opens that section.

The adapter clicks the section header to unfold a folded section.
pq-rulebook supports that click.
The adapter waits one frame before it scrolls, so the layout is correct.
Under `prefers-reduced-motion`, the scroll is instant.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| No tree at all | The tree is outside `#rulebook-content` or the article |
| The tree mounts, then disappears | pq-rulebook rebuilt after the mount. Call the adapter from `onReady` only |
| Two trees | A second `loadRulebook` call, or auto did not skip the rulebook |
| A node does not open a section | The `rule` value does not match `data-section-id` |
| A header does not flash the tree | The tree has no node with that `rule`, or `autoBind` is off and the IDs differ |
| The tree is unstyled | The assets partial is missing from the rules page head |
| The tree has no height | Set `height` or `--pq-tree-height` on the host |
| A 404 on the tree file | The page bundle does not expose the file, or the name is wrong |
| Hugo treats the tree as a page | The file ends in `.md`. Rename it to `.gametree` |
| A heading ID has a suffix | The heading text appears twice. Use the ID with `-2` |

## Optional: a sidebar tree

The adapter can follow the reader through the rulebook.
Put the tree in a sidebar element inside the article:

```html
<aside class="sidebar">
  <div data-gametree
       data-src="/trees/turn.gametree"
       data-height="420px"
       data-theme="pandaqi"></div>
</aside>
```

Then use `follow: true`.
A click on a heading now pans the tree to the matching step.

The tree stays inside the article, so pq-rulebook keeps it.
If your theme puts sidebars outside the article, move the tree inside the article and place it with CSS.

## Optional: a walkable tree

The tree defaults to read mode.
Add a Play button by keeping the toolbar on.
Walk mode starts at the `start` node.

For a print handout, turn the toolbar off:

```html
<pq-gametree src="turn.gametree" toolbar="false" height="520px"></pq-gametree>
```

The print stylesheet removes the chrome anyway.

## Old pq-trees pages

The old module is `assets/lib/pq-trees`.
Do not extend it.
Move a page by:

1. Writing a `.gametree` file with the same steps.
2. Replacing the canvas host with `<pq-gametree>`.
3. Comparing the new page with the old one.
4. Deleting the old module only when no page imports it.

The new tree has themes, zoom, print, media and keyboard support.
That is why the old module stays retired.

## Checklist

- [ ] The package is in `package.json`.
- [ ] Both Hugo mounts are in `config.toml`.
- [ ] The assets partial is on rules pages.
- [ ] `rulebook-default.ts` uses `onReady`.
- [ ] Page-specific loaders use the same wrapper.
- [ ] The tree file is a page resource, not a `.md` page.
- [ ] Every `rule` value matches a real section ID.
- [ ] One `loadRulebook` call per page.
- [ ] Node click, header click and `#hash` all work.
- [ ] The page looks right in light and dark mode.
- [ ] The printed rulebook still fits.
