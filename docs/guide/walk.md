# Walk mode

Walk mode shows one decision at a time.
The reader picks an outcome and moves on.
They can always go back.

Use the Play button in the toolbar, or call:

```ts
tree.play()
tree.play("roll")
tree.stop()
```

- `play()` starts at the `start` node.
- `play(id)` starts at a given node.
- `stop()` returns to read mode.

Walk mode needs the preset to allow it.
`GameTree` does.
A custom diagram preset can set `features: { walk: false }` to hide it.

## What the reader sees

- A bar with the current step.
- The choices as buttons.
- Back, Restart and Exit.
- The chosen path highlighted.
- The rest of the tree still visible.

A step with no choices ends the walk and reports the final node.

## Keyboard

| Key | Action |
| --- | --- |
| `Tab` and `Shift+Tab` | Move focus through the tree and the walk bar |
| `Enter` or `Space` | Select a node. On the current node, take its only choice |
| Arrow keys | Move focus between nodes |
| `Escape` | Exit walk mode |

The focus ring uses `--pq-tree-focus`.
Nodes are buttons in the accessibility tree, not clickable `div`s.

## Read mode

Read mode is a preview.

- Hover a node to highlight it and its path.
- Click a node to open its detail card.
- Click a line to inspect it.
- Click the background to clear the selection.

The list view shows the same content as an outline.
It is the readable fallback on a phone.

## Screen readers

- The host has a name from `title` and a description from `description`.
- Changes are announced through a live region.
- The SVG has `role="group"` and a title.
- Every node has a name from its text.

Walk steps announce the current text.
The end of the walk is announced too.

## Motion

```ts
new GameTree(host, { text, motion: "reduced" })
```

| Value | Effect |
| --- | --- |
| `auto` | Follow `prefers-reduced-motion` |
| `full` | Keep pans, transitions and the draw-in |
| `reduced` | Keep the fade, remove the movement |
| `none` | Remove all animation |

The display panel offers the same choices.
