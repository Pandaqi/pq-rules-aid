# Layout

The tree lays itself out. Start with a working tree, then change only the settings that matter.

## Start with the common settings

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"

const tree = new RulesAid(host, {
  src: "/trees/turn.ruletree",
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
- A `RulesAid` starts in the `right` direction. A plain `Diagram` starts `down`.
- Values in `layout` win over the CSS tokens and the display panel.

## Settings that matter

| Setting | Option | CSS token | Default |
| --- | --- | --- | --- |
| Direction | `direction` | No token | `right` in a ruletree, `down` in a diagram |
| Edge style | `edgeStyle` | No token | `curve` |
| Font size | `layout.fontSize` | `--pq-tree-font-size` | `15px` |
| Maximum node width | `layout.maxNodeWidth` | `--pq-tree-max-node-width` | `240px` |
| Space between levels | `layout.rankGap` | `--pq-tree-rank-gap` | `56px` |
| Space between steps in one level | `layout.siblingGap` | `--pq-tree-sibling-gap` | `28px` |
| Space around the whole drawing | `layout.padding` | `--pq-tree-padding` | `24px` |
| Space between separate parts | `layout.componentGap` | `--pq-tree-component-gap` | `80px` |
| Space for edge labels | `layout.edgeGap` | `--pq-tree-edge-gap` | `12px` |
| Space inside a group box | `layout.groupPadding` | `--pq-tree-group-padding` | `16px` |
| Space inside a node | `layout.padX`, `layout.padY` | `--pq-tree-node-pad-x`, `--pq-tree-node-pad-y` | `14px`, `12px` |
| Short view | `brief` | No token | `false` |
| Return edges | `loopbacks` | No token | `auto` in a ruletree, `full` in a diagram |

`direction` accepts `down`, `right`, `up` and `left`. The tree is laid out again for each direction. Text stays upright.

`edgeStyle` accepts `curve`, `orthogonal` and `straight`. Changing it never moves a node.

The display panel edits these settings:

- Direction and edge style.
- Font size and maximum node width.
- Both gaps and padding.
- Detail level, loopbacks and motion.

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
  --pq-tree-font-size: 14px
}
#tree {
  --pq-tree-max-node-width: 200px
}
#tree {
  --pq-tree-rank-gap: 40px
}
#tree {
  --pq-tree-sibling-gap: 20px
}
#tree {
  --pq-tree-padding: 18px
}
```

- The tree reads the tokens again when its container changes size.
- A container query works too.
- Under a host width of 520 px, the tree adds `data-narrow` and uses smaller defaults.

Pick one place for each value.
Use a `layout` option, a CSS token or the display panel.
A `layout` option has the final say.
The panel slider cannot change that value.

## When the tree is too wide

Try these in order:

1. Lower `maxNodeWidth` to `180`–`220`.
2. Lower `rankGap` and `siblingGap`.
3. Turn the tree with `direction: "down"` or `"left"`.
4. Start in the short view with `brief: true`.
5. Hide the chrome with `toolbar: false` and `settings: false` for an embed.
6. Split a very large tree into two trees that link to each other.

The reader can drag to pan and use the mouse wheel to zoom.
Press **Fit to view** to see the whole tree.
The automatic fit keeps a scale of at least 0.6, so text stays readable.
The Fit button may zoom out further to show the whole tree.

Print uses one A4 page. If the tree needs a scale below 0.55, a hint says to print on A3 or use landscape.

## Return edges and groups

A ruletree turns a return edge into a short tag by default.
The tag names the target, for example `↩ Start`.
A plain diagram draws every return edge.

```ts
new RulesAid(host, { src: "/trees/turn.ruletree", loopbacks: "full" })
```

- Per edge, `{stub: true}` forces a tag and `{stub: false}` keeps the full line.
- A self loop is a small loop on the side of the node.

A group draws one box behind nodes that share a label. It does not change ranks.

```text
Engineering @lead {group: Engineering}
```

A port decides where a line leaves or enters:

```text
[hotfix] --> @ship {fromPort: bottom}
```

```text
[hotfix] --> @ship {toPort: top}
```

Use both keys in one block for a full port pair. Separate attribute pairs with a semicolon.

- Ports are `auto`, `top`, `right`, `bottom` and `left`.
- `auto` picks the side from the direction between the two nodes.
- Lines on the same side are spread apart. Their order follows the other endpoint.

Children keep the order they have in the file. The layout never sorts them by text.

## Technical details

### Manual layout

Set `engine: "manual"` and give each node a centre position:

```ts
import { Diagram } from "@pandaqi/pq-rules-aid/core"
import type { GraphDoc } from "@pandaqi/pq-rules-aid/core"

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
import { moveNode } from "@pandaqi/pq-rules-aid/editor"
```

`Reset layout` in the editor clears every pin and size.

### Your own layout engine

```ts
import { Diagram } from "@pandaqi/pq-rules-aid/core"
import type { LayoutEngine } from "@pandaqi/pq-rules-aid/core"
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

`findOverlaps(boxes)` reports pairs of boxes that overlap.
The automatic engine checks its own result.
Manual layout can overlap because you choose the positions.
The editor reports it and offers a reset.
It does not move your nodes without asking.

### Very large trees

The SVG holds every node and line.
A graph with hundreds of nodes gets slow to pan, print and export.
There is no hard limit.
Still, the result stops being a quick diagram.
