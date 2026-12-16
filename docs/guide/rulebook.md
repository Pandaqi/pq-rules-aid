# pq-rulebook

The adapter connects a tree to a pq-rulebook page. It uses the public pq-rulebook API and a small DOM contract. It does not import the pq-rulebook package.

## Mount a tree

Call the adapter after the rulebook is ready:

```ts
import { loadRulebook } from "@pandaqi/pq-rulebook"
import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook"

loadRulebook({
  onReady: (api) => {
    mountRulebookTrees({ api, autoBind: true, follow: true })
  },
})
```

- Put the call inside `onReady`.
- Do not call the adapter directly after `loadRulebook()`. The rulebook is not ready yet.
- Call `loadRulebook()` once per page.
- The adapter returns the trees it mounted. It returns an empty array when there are none.

For the full pandaqi.com setup, read [pq-rulebook and pandaqi.com](/guide/pandaqi).

## Options

| Option | Meaning |
| --- | --- |
| `api` | The rulebook API. Defaults to `window.PQRulebook.active` |
| `root` | Where to look for trees and sections. Defaults to `api.node` |
| `follow` | Pan the tree to the first match when a section header is clicked |
| `autoBind` | Bind a node when its own ID matches a section ID |
| `onError` | Called with an `Error` when one tree fails to mount |

The adapter never falls back to the whole document. A tree outside the rulebook is a normal page embed.

## Link a node to a section

Add a `rule` attribute with the section ID:

```text
What do you want to do? @turn
  Take one action @act {rule: gameplay}
```

- Click a node with a `rule`. The section opens, scrolls into view and flashes.
- Click a section header. Every node with that `rule` flashes.
- With `follow: true`, the first match also scrolls into view in the tree.
- A folded parent section opens before the target section scrolls in.
- A URL hash such as `#gameplay` highlights that section after the tree loads.

Use the exact section ID from the rulebook. In the DOM it is the `data-section-id` on the header or its section. The adapter compares strings only. It does not derive an ID.

With `autoBind: true`, a node also binds when its own ID equals a section ID:

```text
Set up the board @setup
```

The node ID `setup` binds to the section `setup`. This is opt-in. A coincidental section with the same name should not link without your choice.

## The API surface

```ts
interface RulebookAPI {
  node: HTMLElement
  getSections?: () => {
    id?: string
    node: HTMLElement
    headingNode?: HTMLElement
  }[]
  getSection?: (id: string) => {
    node: HTMLElement
    headingNode?: HTMLElement
  } | null
}
```

Without `getSections`, the adapter reads the DOM:

- `.rulebook-section`
- `.rulebook-section-header`
- `data-section-id` on the header or the section
- the header `id` as a fallback

All selectors live in `src/rulebook/selectors.ts`. A pq-rulebook DOM change is a one-file fix.

## Mount inside the rulebook

- The auto entry skips `#rulebook-content` and `.rulebook-shell`.
- The adapter is the only owner inside a rulebook.
- It mounts both `<pq-rules-aid>` and `[data-rules-aid]`.
- The Hugo shortcode emits `<pq-rules-aid>`:

```markdown
{{< ruletree src="turn.ruletree" >}}
```

The shortcode uses the page language by default. Pass `locale` to override it:

```markdown
{{< ruletree src="turn.ruletree" locale="de" >}}
```

## Check it

1. Load the page with the stylesheet present.
2. Confirm that `mountRulebookTrees` returns at least one tree.
3. Click a node with a `rule`.
4. Click the matching section header.
5. Reload the page with `#gameplay` at the end of the URL.

## Troubleshooting

| Problem | Check |
| --- | --- |
| No trees mount | The call is inside `onReady`, and `api.node` contains the tree |
| A node click does nothing | The node has a `rule`, and its value matches a section ID |
| A header click flashes nothing | The header is `.rulebook-section-header` and the header or its section has a section ID |
| A header click does not pan | `follow` is `true` |
| The wrong section opens | Two sections share an ID, or the tree is outside `root` |
| The tree has no height | Load `style.css` and set `height` on the host |

## Accessibility

- A node is a focusable button with a name.
- A header click highlights and pans. It does not steal focus.
- A node click may scroll the page, because the reader asked for the rule text.
