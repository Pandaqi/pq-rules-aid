# Walk mode

Walk mode turns a tree into a guided path. The reader makes one choice at a time and can
always go back.

```ts
tree.play();            // start at meta.start
tree.play("roll");      // start at a given node
tree.stop();            // back to read mode
```

The preset must allow it: `features: { walk: true }`. `GameTree` does; the M8 process
flow sets `walk: false` and gets no Play button.

## What the reader sees

- A bar with the current step, the choices as buttons, Back, Restart and Exit.
- The chosen path stays highlighted; the rest of the tree stays visible.
- On a step with no choices, the walk ends and reports the final node.

## Keyboard

| Key | Action |
| --- | --- |
| `Tab` / `Shift+Tab` | Move focus through the tree and the walk bar |
| `Enter` or `Space` | Select a node; on the current node, take its only choice |
| Arrow keys | Move focus between nodes |
| `Escape` | Exit walk mode |

The focus ring uses `--pq-tree-focus`. Nodes are buttons in the accessibility tree, not
clickable `div`s.

## Read mode

Read mode is a preview: hover highlights a node and its path, the detail card shows the
note, rule and media, and a click opens the card without leaving the tree. The list view
is the same content as an outline; it is the readable fallback on a phone.

Clicking a line inspects it: the link is highlighted and the status line names the label
and both endpoints. Click a node or the background to clear it.

## Screen readers

The host has a name from `title` and a longer description from `description`. Changes are
announced through a live region. The SVG carries `role="group"` and a title; every node
has an accessible name from its text. Walk steps announce the current text and, at the
end, that the path is finished.

## Motion

```ts
new GameTree(host, { text, motion: "reduced" });
```

`auto` follows `prefers-reduced-motion: reduce`. `full` keeps pans, transitions and the
draw-in; `reduced` keeps the fade but removes the movement; `none` removes all animation.
The display panel offers the same choices.
