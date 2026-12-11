# Layout

The layout is automatic by default.
It places the steps, routes the lines and fits the result.
Two engines are built in.

- **Layered** for trees, merges, loops and disconnected parts.
- **Manual** for a freeform diagram with your own positions.

## Change the direction and spacing

```ts
const tree = new GameTree(host, {
  text,
  direction: "right",
  layout: {
    fontSize: 15,
    maxNodeWidth: 220,
    rankGap: 72,
    siblingGap: 28,
    padding: 24,
    edgeGap: 14,
    groupPadding: 16,
    componentGap: 48,
  },
})
```

- `direction` is `down`, `right`, `up` or `left`.
- `rankGap` is the space between levels.
- `siblingGap` is the space between steps in one level.

The same engine runs in every direction.
A rotated tree is laid out again, not turned with CSS.
Text stays upright.

The display panel edits the font size, the node width, both gaps, the padding and the edge style.
Those values are stored per document unless `persist: false`.

## Change the metrics from CSS

Every distance is a token.
You can set them on the host or on any ancestor.

```css
#tree {
  --pq-tree-font-size: 14px;
  --pq-tree-rank-gap: 40px;
  --pq-tree-sibling-gap: 20px;
  --pq-tree-max-node-width: 200px;
}
```

The tree reads the tokens again when its container changes size.
A container query works too.

## Order and groups

Children keep the order they have in the file.
The layout does not sort them by text.

A group is a visual box:

```text
Engineering @lead {group: Engineering}
```

Nodes with the same `group` get one box behind them.
The box does not change ranks or turn the graph into swimlanes.

## Ports

A port decides where a line leaves or enters:

```text
[hotfix] --> @ship {fromPort: bottom; toPort: top}
```

- Ports are `auto`, `top`, `right`, `bottom` and `left`.
- `auto` picks the side by the direction to the other node.
- Explicit ports anchor at the middle of that side.

Several lines on one side are spread apart.
Their order follows the other endpoint.
Labels do not stack on top of each other.

## Edge styles

The three styles share the same waypoints:

- `curve` is a line with small rounded corners.
- `orthogonal` turns at right angles.
- `straight` draws direct lines.

Switching the style never moves a node.

## Lines that go back

- An edge that goes up a rank is a return edge.
- A game tree cuts it to a short stub by default.
- A plain diagram draws every return path by default.
- Set `loopbacks: "auto"` to cut return edges in any diagram.
- The tag names the target.
- A return to the start shows `↩ Start`.
- This stops a loop from covering the tree.

```ts
new GameTree(host, { text, loopbacks: "full" })
```

`loopbacks: "full"` draws every return path.
Per edge, `{stub: true}` forces a stub and `{stub: false}` blocks one.
See [Write a tree](/guide/syntax) for the file syntax.

A self loop is a small loop on the side of the node.

The router gives every line its own lane between ranks.
Long edges get a safe path around the boxes.
The test suite checks every gallery tree for shared segments between unrelated lines.

## Manual layout

Set `engine: "manual"` and give each node a position:

```ts
const doc: GraphDoc = {
  meta: {},
  nodes: [
    { id: "a", text: "A", pos: { x: 120, y: 80 } },
    { id: "b", text: "B", pos: { x: 320, y: 180 } },
  ],
  edges: [{ id: "a->b:0", from: "a", to: "b", role: "link", style: "curve" }],
}

new Diagram(host, { doc, layout: { engine: "manual" } })
```

A position is the centre of the node.
Nodes without a position go into a grid to the right of the pinned nodes.

Pure helpers are exported by the editor entry:

```ts
import { moveNode } from "@pandaqi/pq-gametrees/editor"

const pinned = moveNode(doc, "a", { x: 200, y: 120 })
const free = moveNode(pinned, "a", null)
```

`moveNode` returns a new document.
`Reset layout` in the editor clears every pin and size.

## Overlaps

The automatic engine places nodes in bands and checks the result.
`findOverlaps(boxes)` reports any pair that still overlaps.

Manual layout can overlap because you choose the positions.
The editor reports it and offers a reset.
It does not move your nodes without asking.

## Huge graphs

200 nodes lay out in tens of milliseconds on a laptop.
The SVG holds every node and line.
Above about 500 nodes the print fit and the hit areas get slow.
That is a known limit, not a promise.

## Use your own engine

```ts
import type { LayoutEngine, LayoutResult } from "@pandaqi/pq-gametrees/core"

const radial: LayoutEngine = {
  layout(doc, context): LayoutResult {
    // Place nodes on rings and return boxes, routes, groups and bounds.
  },
}

new Diagram(host, { doc, layout: { engine: radial } })
```

The contract is one object with a `layout` function.
It gets the document and a context with the measure function and the options.
It returns boxes, routes, optional group boxes and bounds.

`examples/generality/radial.ts` is a working 60-line ring engine.
The unit test shows that the interface is enough for a non-layered layout.
