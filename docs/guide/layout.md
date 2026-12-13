# Layout

The tree lays itself out. Start with a working tree, then change only the settings that matter.

## Start with the common settings

```ts
import { GameTree } from "@pandaqi/pq-gametrees"

const tree = new GameTree(host, {
  src: "/trees/turn.gametree",
  direction: "right",
  edgeStyle: "curve",
  brief: true,
  layout: {
    fontSize: 15,
    maxNodeWidth: 220,
    rankGap: 72,
    siblingGap: 28,
    padding: 24,
  },
})
```

- The host needs a width and a height.
- A `GameTree` starts in the `right` direction. A plain `Diagram` starts `down`.
- Values in `layout` win over the CSS tokens and the display panel.

## Settings that matter

| Setting | Option | CSS token | Default |
| --- | --- | --- | --- |
| Direction | `direction` | — | `right` in a game tree, `down` in a diagram |
| Edge style | `edgeStyle` | — | `curve` |
| Font size | `layout.fontSize` | `--pq-tree-font-size` | `15px` |
| Maximum node width | `layout.maxNodeWidth` | `--pq-tree-max-node-width` | `240px` |
| Space between levels | `layout.rankGap` | `--pq-tree-rank-gap` | `56px` |
| Space between steps in one level | `layout.siblingGap` | `--pq-tree-sibling-gap` | `28px` |
| Space around the whole drawing | `layout.padding` | `--pq-tree-padding` | `24px` |
| Space between separate parts | `layout.componentGap` | `--pq-tree-component-gap` | `80px` |
| Space for edge labels | `layout.edgeGap` | `--pq-tree-edge-gap` | `12px` |
| Space inside a group box | `layout.groupPadding` | `--pq-tree-group-padding` | `16px` |
| Space inside a node | `layout.padX`, `layout.padY` | `--pq-tree-node-pad-x`, `--pq-tree-node-pad-y` | `14px`, `12px` |
| Short view | `brief` | — | `false` |
| Return edges | `loopbacks` | — | `auto` in a game tree, `full` in a diagram |

`direction` accepts `down`, `right`, `up` and `left`. The tree is laid out again for each direction. Text stays upright.

`edgeStyle` accepts `curve`, `orthogonal` and `straight`. Changing it never moves a node.

The display panel edits the direction, edge style, font size, maximum node width, both gaps, padding, detail level, loopbacks and motion.

```ts
tree.setDirection("down")
tree.setEdgeStyle("orthogonal")
tree.setBrief(false)
tree.setLayoutOptions({ maxNodeWidth: 200 })
```

- The panel saves its choices per document unless you set `persist: false`.
- `toolbar: false` removes the toolbar.
- `settings: false` removes only the Display settings button.

## Change the metrics from CSS

Every distance is a token. Set a token on the host or on any ancestor.

```css
#tree {
  --pq-tree-font-size: 14px;
  --pq-tree-max-node-width: 200px;
  --pq-tree-rank-gap: 40px;
  --pq-tree-sibling-gap: 20px;
  --pq-tree-padding: 18px;
}
```

- The tree reads the tokens again when its container changes size.
- A container query works too.
- Under a host width of 520 px, the tree adds `data-narrow` and uses smaller defaults.

Pick one place for each value: a `layout` option, a CSS token, or the display panel. A `layout` option has the final say, so the panel slider cannot change that value.

## When the tree is too wide

Try these in order:

1. Lower `maxNodeWidth` to `180`–`220`.
2. Lower `rankGap` and `siblingGap`.
3. Turn the tree with `direction: "down"` or `"left"`.
4. Start in the short view with `brief: true`.
5. Hide the chrome with `toolbar: false` and `settings: false` for an embed.
6. Split a very large tree into two trees that link to each other.

The reader can also drag to pan, use the mouse wheel to zoom, and press **Fit to view**. The automatic fit keeps a scale of at least 0.6, so the text stays readable. The Fit button may zoom out further to show the whole tree.

Print uses one A4 page. A tree that needs a scale below 0.55 shows a hint: print on A3 or use landscape.

## Return edges and groups

A game tree turns a return edge into a short tag by default. The tag names the target, for example `↩ Start`. A plain diagram draws every return edge.

```ts
new GameTree(host, { src: "/trees/turn.gametree", loopbacks: "full" })
```

- Per edge, `{stub: true}` forces a tag and `{stub: false}` keeps the full line.
- A self loop is a small loop on the side of the node.

A group draws one box behind nodes that share a label. It does not change ranks.

```text
Engineering @lead {group: Engineering}
```

A port decides where a line leaves or enters:

```text
[hotfix] --> @ship {fromPort: bottom; toPort: top}
```

- Ports are `auto`, `top`, `right`, `bottom` and `left`.
- `auto` picks the side from the direction between the two nodes.
- Lines on the same side are spread apart. Their order follows the other endpoint.

Children keep the order they have in the file. The layout never sorts them by text.

## Technical details

### Manual layout

Set `engine: "manual"` and give each node a centre position:

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core"
import type { GraphDoc } from "@pandaqi/pq-gametrees/core"

const doc: GraphDoc = {
  meta: {},
  nodes: [
    { id: "a", text: "A", kind: "step", pos: { x: 120, y: 80 } },
    { id: "b", text: "B", kind: "step", pos: { x: 320, y: 180 } },
  ],
  edges: [{ id: "a->b:0", from: "a", to: "b" }],
}

new Diagram(host, { doc, layout: { engine: "manual" } })
```

- A position is the centre of the node.
- Nodes without a position go into a grid to the right of the pinned nodes.
- `moveNode(doc, id, { x, y })` pins a node. `moveNode(doc, id, null)` releases it. Both return a new document.

```ts
import { moveNode } from "@pandaqi/pq-gametrees/editor"
```

`Reset layout` in the editor clears every pin and size.

### Your own layout engine

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core"
import type { LayoutEngine } from "@pandaqi/pq-gametrees/core"
// doc comes from the manual example above.

const row: LayoutEngine = {
  id: "row",
  layout(doc, context) {
    // Use context.measure and context.options.
    // This empty result is a valid starting point.
    return { boxes: new Map(), routes: [], bounds: { x: 0, y: 0, w: 0, h: 0 } }
  },
}

new Diagram(host, { doc, layout: { engine: row } })
```

- `id` is required.
- `context.measure` tells you how wide text is.
- `context.options` holds the resolved layout settings.
- The result is `{ boxes, routes, bounds, groups? }`.

`examples/generality/radial.ts` is a small working ring engine.

### Check for overlaps

`findOverlaps(boxes)` reports pairs of boxes that overlap. The automatic engine checks its own result. Manual layout can overlap because you choose the positions. The editor reports it and offers a reset; it does not move your nodes without asking.

### Very large trees

The SVG holds every node and line. A graph with hundreds of nodes gets slow to pan, print and export. There is no hard limit, but the result stops being a quick diagram.
