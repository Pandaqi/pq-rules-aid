# pq-rulebook

The adapter connects a tree to a pq-rulebook page.
It has no dependency on pq-rulebook.
It uses the documented API and a small DOM contract.

For pandaqi.com, read [pq-rulebook and pandaqi.com](/guide/pandaqi).
That page has the exact files and the loader change.

## Mount

Call the adapter after the rulebook is ready:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"
import { mountRulebookTrees } from "@pandaqi/pq-gametrees/rulebook"

loadRulebook({
  onReady: (api) => {
    mountRulebookTrees({ api, autoBind: true, follow: true })
  },
})
```

`loadRulebook()` returns `void`.
It waits for the window load event.
The API arrives in `onReady`.

Do not call the adapter on the next line.
That is too early.
Do not call `loadRulebook()` twice on one page.

## Options

| Option | Meaning |
| --- | --- |
| `api` | A rulebook API object. Defaults to `window.PQRulebook.active` |
| `root` | Where to look for trees. Defaults to `api.node` |
| `follow` | Pan the tree when a rulebook heading is clicked |
| `autoBind` | Bind a node to a section when their IDs match |
| `onError` | Report a mount error |

`mountRulebookTrees` never falls back to the document.
A tree outside a rulebook is a normal page embed.
The adapter waits for the host's ready event.

## Both directions

- Click a rulebook header: every node with that `rule` flashes. With `follow`, the tree pans to the first one.
- Click a node with a `rule`: the section opens, the heading scrolls into view and flashes.
- Folded ancestors open first.
- The URL hash is read after load and checked again when a tree document changes. `#gameplay` highlights that section.

```text
What do you want to do? @turn
  Take one action @act {rule: gameplay}
```

The `rule` value is the section ID.
pq-rulebook makes it from the heading text: `Gameplay` becomes `gameplay`.
A duplicate gets `-2`.

With `autoBind: true`, a node also binds when its own ID matches a section ID.
This is opt-in.
A coincidental `turn` section should not link without your choice.

## The API surface

```ts
interface RulebookAPI {
  node: HTMLElement
  shell?: HTMLElement
  getSections?: () => { id?: string; node: HTMLElement; headingNode?: HTMLElement }[]
  getSection?: (id: string) => { node: HTMLElement; headingNode?: HTMLElement } | null
}
```

Without `getSections`, the adapter reads the DOM contract:

- `.rulebook-section`
- `.rulebook-section-header`
- `data-section-id`

All selectors live in `src/rulebook/selectors.ts`.
A pq-rulebook DOM change is a one-file fix.

## Mount only inside the rulebook

The auto entry skips `#rulebook-content` and `.rulebook-shell`.
pq-rulebook replaces its source content during the build.
The adapter is the only owner inside a rulebook.
It mounts with `mountAll(api.node, { force: true })`.

The shortcode emits `<pq-gametree>`.
A query for only `[data-gametree]` would miss it.
The adapter looks for both.

## Rules for the page author

- There must be one `loadRulebook()` call per page.
- Put the tree inside the article that pq-rulebook builds.
- Give the tree a real height.
- Keep the tree file next to the page or in the site assets.
- Do not edit heading IDs after pq-rulebook builds them.

## Accessibility

Nodes are buttons with names.
Headers keep their own semantics.
A header click does not steal focus.
It only highlights and pans.
A node click may scroll the page, because the reader asked for the rule text.
