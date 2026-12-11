# Layout

The default engine is layered: longest-path ranks, barycenter ordering, and routes that
never run through a node box. The second engine is manual: every node has an `x`/`y`.

## Direction and spacing

```ts
new GameTree(host, {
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
});
```

`direction` is `down` (default), `right`, `up` or `left`. `rankGap` is the distance
between levels, `siblingGap` between nodes in one level. The same layout runs for every
direction; a rotated tree is not a second implementation.

The display panel edits font size, node width, both gaps, padding and edge style. The
values persist per document unless `persist: false`.

## Order and groups

Children keep the order they have in the file. The layout does not sort them by text.
A group (`group: Engineering`) is a visual band: nodes of one group stay together in every
rank, so their boxes do not overlap. A group never changes a rank; it only shifts nodes
sideways inside their rank.

Group boxes are drawn behind the graph. They are annotations, not swimlanes.

## Ports and edge styles

```ts
edge.ports = { from: "bottom", to: "top" };
```

Ports are `auto`, `top`, `right`, `bottom` or `left`. Forward edges honour an explicit
port. A long edge keeps its safe side; a back edge runs around the outside of the ranks it
touches and uses the safe outer side. This is what makes loops readable.

Edge styles are `curve`, `orthogonal` and `straight`. All three share the same waypoints,
so switching style never moves a node. `curve` is a polyline with small rounded corners:
no overshoot, no loops.

## Strict line separation

Display settings has **Strict line separation**. It is off by default. When it is on, the
layout widens the return lanes and moves a shared segment sideways when two unrelated
lines use the same corridor.

```ts
new GameTree(host, { text, layout: { strictSeparation: true } });
```

On the Catan tree it removes the shared segments between unrelated lines. It can add a
few extra turns and make the tree a little wider, so the default stays as it is. The
layout test checks both trees: Catan and Pandemic may not gain crossings or shared
segments above their recorded limits, and strict mode must have zero shared segments
between unrelated lines.

## Manual layout

```ts
const doc: GraphDoc = {
  meta: {},
  nodes: [
    { id: "a", text: "A", pos: { x: 120, y: 80 } },
    { id: "b", text: "B", pos: { x: 320, y: 180 } },
  ],
  edges: [{ id: "a->b:0", from: "a", to: "b", role: "link", style: "curve" }],
};
new Diagram(host, { doc, layout: { engine: "manual" } });

// Pure operations: they return a new document.
import { moveNode } from "@pandaqi/pq-gametrees/editor";
const pinned = moveNode(doc, "a", { x: 200, y: 120 }); // pin, in board units
const free = moveNode(pinned, "a", null);               // unpin
```

A pinned node is a centre point, not a top-left corner. Unpinned nodes in a manual graph
fall back into a grid to the right of the pins. "Reset layout" in the editor clears every
pin and size.

## No overlaps

The engine places nodes in bands and checks the result. `findOverlaps(boxes)` reports a
pair that still overlaps; the editor's "Reset layout" and the demos print the count. Node
sizes come from measured text, so a long note can push a box wider until it wraps at
`maxNodeWidth`.

## Huge graphs

200 nodes lay out in tens of milliseconds on a laptop. There is no virtualization: the
SVG holds every node and edge. Above roughly 500 nodes the print fit and the hit areas get
slow. That is a known limit, not a promise.

## Custom engine

```ts
import type { LayoutEngine, LayoutResult } from "@pandaqi/pq-gametrees/core";

const radial: LayoutEngine = {
  layout(doc, context): LayoutResult {
    // place nodes on rings, then return boxes, routes, groups and bounds
  },
};
new Diagram(host, { doc, layout: { engine: radial } });
```

The contract is `LayoutEngine`. `examples/generality/radial.ts` is a 60-line ring engine
and the unit test proves the interface is enough for a non-layered layout.
