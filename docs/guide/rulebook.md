# Rulebook

`pq-rulebook` is a separate package. The adapter here has no dependency on it: it uses a
small documented surface or the plain DOM contract.

## Mount

```ts
import { mountRulebookTrees } from "@pandaqi/pq-gametrees/rulebook";

// After pq-rulebook is ready:
mountRulebookTrees({ follow: true, autoBind: true });
```

Options:

| Option | Meaning |
| --- | --- |
| `api` | A `RulebookAPI` object; defaults to `window.PQRulebook.active` |
| `root` | Where to look for `<pq-gametree>`; defaults to the rulebook node |
| `follow` | Pan the tree when a rulebook heading is clicked |
| `autoBind` | Bind a node to a section when their IDs match |
| `onError` | Report a mount or parse error |

`mountRulebookTrees` never falls back to `document`: a tree outside the rulebook is a
normal page embed, and the adapter waits for the host's ready event.

## Both directions

- A section header click highlights the matching node and, with `follow`, pans to it.
  Folded ancestors open first.
- A node click opens the section named by its `rule`. The adapter scrolls the heading into
  view and flashes it.
- The URL hash is read once after load: `#gameplay` highlights that section.

```text
Your turn begins @turn
  Take one action @act {rule: gameplay}
```

## The API surface

```ts
interface RulebookAPI {
  node: HTMLElement;
  shell?: HTMLElement;
  getSections?: () => { id?: string; node: HTMLElement; headingNode?: HTMLElement }[];
  getSection?: (id: string) => { node: HTMLElement; headingNode?: HTMLElement } | null;
}
```

Without `getSections`, the adapter reads `.rulebook-section`, `data-section-id` and the
heading's `id` from the DOM. That is the fallback contract, not a second integration.

## Hugo

`dist/hugo/` contains a shortcode and a partial:

```
{{< gametree src="page.gametree" >}}
```

The shortcode mounts a tree after the page's `onReady` event and works with a page-bundle
`.gametree` file. `format: headings` is supported, so a rulebook page can keep its headings
in Markdown and still draw the tree.

## Accessibility

Nodes are buttons with names. Headers keep their own semantics. The adapter does not steal
focus on a header click; it only highlights and pans. A node click may scroll the page, as
the reader asked for the rule text.
