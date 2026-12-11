# M2 — Layout

> **Status:** done. The layout tests and the line-separation test pass.

**Goal:** turn a document into tidy, deterministic boxes and edge routes. No DOM, no dependencies, no surprises. The same engine lays out a turn tree, an org chart or a process flow.

**Time:** one day. **Depends on:** [M1](01-format-parser.md). **Unlocks:** [M3](03-renderer.md).

Part of the [roadmap](../../ROADMAP.md).

## Two engines and one contract

The core ships a layered engine (trees, DAGs, cycles, merges, components) and a manual engine
(pinned freeform diagrams). A host can pass its own function. There is no plugin registry.

```ts
type Measure = (text: string, style: TextStyle) => number;

interface TextStyle {
  fontFamily: string;
  fontSize: number;      // 15 by default, read from --pq-tree-font-size
  fontWeight: number;    // 500
  lineHeight: number;    // 1.35
  padX: number;          // 14
  padY: number;          // 12
}

interface LayoutOptions {
  engine?: LayoutEngine | "layered" | "manual";
  measure: Measure;
  direction?: "down" | "right" | "up" | "left";
  edgeStyle?: EdgeStyle;   // default for edges whose style is undefined
  minNodeWidth?: number;   // 120
  maxNodeWidth?: number;   // 240
  rankGap?: number;        // 56
  siblingGap?: number;     // 28
  componentGap?: number;   // 80
  padding?: number;        // 24
  groupPadding?: number;   // 16, around a visual group box
  edgeGap?: number;        // 12, ports spread along a side
  labelGap?: number;       // 10
  mediaGap?: number;       // 8
  fontFamily?: string;     // read from --pq-tree-font
  fontSize?: number;       // 15
  fontWeight?: number;     // 500
  lineHeight?: number;     // 1.35
  padX?: number;           // 14
  padY?: number;           // 12
}

interface LayoutContext {
  measure: Measure;
  options: Required<LayoutOptions>;
}

interface LayoutEngine {
  id: string;
  layout(doc: GraphDoc, ctx: LayoutContext): LayoutResult;
}

interface TextRun { text: string; bold: boolean; italic: boolean; }

interface NodeBox {
  id: NodeId;
  x: number; y: number; w: number; h: number;   // top-left
  lines: TextRun[][];
  kind: string;
  shape: Shape;
  media?: Media;
  pinned: boolean;
}

interface EdgeRoute {
  id: string;
  from: NodeId; to: NodeId;
  points: { x: number; y: number }[];  // waypoints; the renderer turns them into a path
  back: boolean;                       // drawn around the side: rank[to] <= rank[from]
  label?: { x: number; y: number };
  icon?: string;
  style: EdgeStyle;
}

interface GroupBox {                  // a visual box; it does not affect ranking
  id: string; x: number; y: number; w: number; h: number; label: string;
}

interface LayoutResult {
  boxes: Map<NodeId, NodeBox>;
  routes: EdgeRoute[];
  groups?: GroupBox[];                // visual boxes; a custom engine may omit them
  bounds: { x: number; y: number; w: number; h: number };
}

function layout(doc: GraphDoc, options: LayoutOptions): LayoutResult;
```

The controller builds a `TextStyle` from these fields and the computed font, and passes it to
`measure`; the layout does not read CSS itself. `style` is not a separate object in the public
options.

`edgeStyle` is the default for edges whose `style` is undefined; a per-edge style wins. The layout
copies the resolved style and the edge icon into each `EdgeRoute`.

The layout owns text wrapping and box sizes. The renderer only draws `lines`, media and paths. The
controller creates the `measure` callback with a canvas 2D context, reads the metrics from CSS, and
re-runs the layout once after `document.fonts.ready`, because a late web font changes every width.

## Metrics from CSS

Every visual distance is a token, so a page can tune the tree without JS and the editor can write the
same values:

| Layout option | CSS token | Default |
| --- | --- | --- |
| `fontFamily` | `--pq-tree-font` | inherited body font |
| `fontSize` | `--pq-tree-font-size` | `15px` |
| `fontWeight` | `--pq-tree-font-weight` | `500` |
| `lineHeight` | `--pq-tree-line-height` | `1.35` |
| `minNodeWidth` | `--pq-tree-min-node-width` | `120px` |
| `maxNodeWidth` | `--pq-tree-max-node-width` | `240px` |
| `padX` / `padY` | `--pq-tree-node-pad-x` / `--pq-tree-node-pad-y` | `14px` / `12px` |
| `rankGap` | `--pq-tree-rank-gap` | `56px` |
| `siblingGap` | `--pq-tree-sibling-gap` | `28px` |
| `componentGap` | `--pq-tree-component-gap` | `80px` |
| `padding` | `--pq-tree-padding` | `24px` |
| `groupPadding` | `--pq-tree-group-padding` | `16px` |
| `edgeGap` | `--pq-tree-edge-gap` | `12px` |
| `labelGap` | `--pq-tree-label-gap` | `10px` |
| `mediaGap` | `--pq-tree-media-gap` | `8px` |

Precedence: explicit JS option → computed CSS token on the host → theme default. The controller
reads the computed values, so a theme or a host page can set them on `.pq-tree` or on one instance.
The layout never calls `getComputedStyle`; the controller passes numbers. This keeps M2 testable in
Node.

Container queries change the tokens on narrow hosts:

```css
.pq-tree { --pq-tree-font-size: 15px; --pq-tree-rank-gap: 56px; }

@container (max-width: 520px) {
  .pq-tree {
    --pq-tree-font-size: 14px;
    --pq-tree-max-node-width: 200px;
    --pq-tree-rank-gap: 40px;
    --pq-tree-sibling-gap: 20px;
    --pq-tree-padding: 16px;
  }
}
```

The controller re-reads the tokens on `ResizeObserver`; if a metric changed, it re-lays out and fits.
No second "mobile layout" code path. The user can override any token with the settings panel.

## Pipeline (layered)

Borrow the layered approach from dagre and ELK. Implement only this subset.

### 1. Graph and cycle edges

Build outgoing and incoming maps from `doc.edges`. Run a depth-first search (DFS) from the start,
then from every unvisited source (a node with no incoming edge; if a component is a pure cycle with
no source, use its first node). An edge to a node that is still on the DFS stack closes a cycle;
ignore it for ranking. This DFS is for cycle removal only. Do not use its "back edge" label for
drawing: route by rank after ranking, so a ranking change cannot send an upward edge across the
boxes.

Disconnected components are laid out one after another along the rank axis, separated by
`componentGap`. They never share ranks. This is what makes a graph with three roots readable.

### 2. Ranks

Longest-path ranking on the remaining DAG with Kahn's algorithm (repeatedly place a node whose
parents are all placed). Rank 0 for every source (no incoming edge); if the start has a parent, its
rank follows that parent, not an artificial zero. A node takes `max(rank(parent)) + 1`. Place each
disconnected component after the main graph by adding an offset.

After ranking, classify routes by rank, not by DFS: `rank[to] > rank[from]` is a forward edge;
`rank[to] <= rank[from]` is upward and is drawn around the side. With longest-path ranking this is
normally the cycle edge; the rule keeps drawing correct if the ranking changes.

### 3. Dummy nodes

For each non-back edge that spans more than one rank, insert invisible dummy points in each
intermediate rank. Dummies take part in ordering and reserve space, so long edges do not run across
node boxes. Keep a chain list `[source, d1, d2, target]` for routing.

### 4. Order within ranks

Start with DFS preorder. Do four sweeps: top-down, bottom-up, top-down, bottom-up. In each sweep,
sort a rank by the barycenter of its neighbors in the previous rank (their average across-rank
position). Keep ties stable by first appearance, then by ID, so the output is deterministic.

### 5. Coordinates

- Rank axis: each rank starts after the tallest box in the previous rank plus `rankGap`.
- Across ranks: place boxes left to right with `siblingGap`, centered on the graph.
- Alignment: two passes (parent median, then child median) to pull children under parents and
  parents over children. Resolve collisions by pushing right, then recenter the rank.
- A tall wide tree should stay readable. Do not optimize for perfect edge length; optimize for clear
  parent–child lines.
- Text wrapping uses `maxNodeWidth`; a long word breaks at character boundaries rather than
  overflowing. A node with media reserves the media box before wrapping the text.

### 6. Direction

Run the whole algorithm in "down" space. For `right`, transpose the final coordinates and swap
`w`/`h`. For `up`, mirror the rank axis and transpose; for `left`, transpose and mirror the cross
axis. One algorithm, four directions, no duplicated layout code. Ports map through the same
transform: `top` in down-space becomes `right` in right-space, and so on.

The toolbar "Rotate" button cycles the four directions and re-lays out. Text stays upright, which is
why this is a re-layout and not a CSS rotation.

### 7. Manual positions

After the automatic layout, any node with `pos` from the editor is pinned by its center. Keep its
current size. Re-route edges to the new position. Do not re-rank. Show a "Reset layout" action in the
editor, because a pinned node can overlap its neighbors.

The `manual` engine uses only pinned positions. Unpinned nodes go into a simple grid to the right of
the pinned bounds, so a half-finished freeform diagram still shows everything. Edges route with
straight or orthogonal waypoints; no ranking, no dummies. `findOverlaps(boxes)` reports intersections
and the editor offers "Resolve overlaps" (push the later node along the smallest axis). Automatic
layout never overlaps; manual layout is the user's choice and is flagged, not silently moved.

### 8. Edge routes

- Forward edge: leave the source port, pass through its dummy points, enter the target port. Use
  waypoints. The renderer turns them into a curve, an orthogonal path or a straight line.
- Ports: `auto` picks the side by the direction to the other node. Explicit `fromPort`/`toPort`
  anchor at the center of that side. Multiple edges on one side are spread by `edgeGap` and sorted by
  the other endpoint, so two labels do not sit on top of each other.
- Upward edge (`rank[to] <= rank[from]`): leave the right side, run around the right edge of the
  bounds, and enter the target's right side. Dashed by default. A self-loop is a small loop on the
  right side.
- Labels: place the label at `labelPos` (default 0.5) along the route, offset by `labelGap`. The
  renderer draws the background pill. Collision handling: only avoid the source and target boxes;
  do not build a full label solver.
- The route's `points` must already avoid node boxes. The renderer may round corners, but it may not
  create a new crossing through a box. For curves, the dummy points keep the Bézier corridor clear.

### 9. Groups

After node positions are final, group nodes by `node.group`. For each group, take the union of its
member boxes, expand by `groupPadding`, and put the group name in the top padding. Emit a `GroupBox`
with the group name. Do not move nodes and do not re-rank: this is a visual annotation, not a
swimlane. Overlapping groups are allowed; draw them in first-node order and let the editor warn.
Groups with one member still draw. The manual engine computes the same boxes from its pinned
positions; a custom engine may omit `groups`.

### 10. Bounds

Union of all boxes, all route points (including control points), labels and group boxes, plus
`padding`. `bounds` always contains every box, even pinned ones. `fit()` uses these bounds.

## Responsiveness is a layout property

The layout works in graph units, not screen pixels. That is deliberate: zooming and panning never
change the graph. Responsiveness comes from three things:

1. The container-query tokens above (font size, gaps, max width, padding).
2. The controller's `fit()` on `ResizeObserver` and on font load.
3. The layout's no-overlap guarantee and text wrapping at the current max width.

At 320 px the toolbar collapses, the panel becomes a bottom sheet and the tree can be zoomed/panned;
at 1440 px the same tree fills the space. The graph is not re-ranked for a phone; only its metrics
change. A very wide tree can be viewed in landscape or printed on A3; the print warning in M3 covers
that.

## A debug page first

Before the renderer exists, add `examples/layout-debug.html`. It imports the layout, uses a canvas
measurer, and draws plain rectangles, text and paths in one SVG. Add buttons for the four directions,
edge styles, and sliders for font size, rank gap, sibling gap, padding and max width. Add a dropdown
for the fixtures. Use it as the visual gate: four fixtures must look readable at a glance. If they do
not, fix the layout here. Polishing it after the renderer is much slower.

## Tests

- No two node boxes overlap (allow 1 px for rounding) in automatic layout.
- Box width is within `minNodeWidth..maxNodeWidth`; height fits `lines.length` plus media.
- Every route starts at a source port and ends at a target port (within 1 px).
- `bounds` contains every box, every route point and every label.
- Deterministic: two runs on the same input give deep-equal output.
- All four directions transpose/mirror the `down` result (dimensions swap, topology unchanged).
- Explicit ports are honored; auto ports choose the expected side.
- Curve, orthogonal and straight routes share the same waypoints; the renderer's path differs.
- Manual positions are honored within 1 px; `findOverlaps` reports a deliberate overlap.
- A cycle fixture terminates and places every node.
- A cycle-closing edge that points to an earlier rank is routed around the side (`back: true`),
  not across the boxes.
- Two disconnected components both get placed and separated by `componentGap`.
- Every group box contains its member boxes plus `groupPadding`; group boxes do not change node
  positions or ranks; overlapping groups are allowed; group boxes are in `bounds`.
- Media reserves space: a node with a 64×64 left image is wider than the same node without it; a top
  image increases its height.
- Changing `maxNodeWidth`, `fontSize`, `rankGap` or `padding` changes the result as expected; the
  no-overlap check still holds.
- A custom `LayoutEngine` returning a fixed result is used verbatim by the controller contract.
- A 200-node chain and a 200-node wide tree: no overlaps; print the layout time. Target is under
  30 ms on the dev laptop. Do not fail CI on a slow runner.

## Steps

- [ ] Write `src/layout/measure.ts`: run splitting for `**bold**` and `*italic*`, greedy word wrap,
      media reservation, box size. Test with a fake monospace measure.
- [ ] Write the DFS back-edge pass and longest-path ranks.
- [ ] Write dummies and the ordering sweeps. Print a crossing count in the debug page while
      iterating; remove it before M3.
- [ ] Write coordinates, alignment and collision resolution.
- [ ] Write ports, waypoints, back routes and self-loops.
- [ ] Write the four direction transforms and manual positions.
- [ ] Write `findOverlaps` and the manual engine's grid fallback.
- [ ] Compute group boxes from the final boxes in both engines; include them in `bounds`.
- [ ] Build the debug page. Check all fixtures (including a grouped one) in four directions and
      three edge styles.
- [ ] Freeze the output format: node boxes have `x, y, w, h, lines, media`; routes have `points`,
      `back`, `label`, `style`. M3 depends on it.

## Cut line

- No crossing minimization beyond four barycenter sweeps.
- No label collision solver, no edge bundling.
- No incremental layout. Recompute on every change; these graphs are small.
- No force-directed or radial engine in core. M8 can add a 60-line radial example against the
  `LayoutEngine` interface.
- No swimlane/cluster ranking. Group boxes are visual only; positions come from the same layout.
- No arbitrary free rotation; four directions only.
- No multi-page tiling. Print scales one page.

## Done when

- All layout tests pass and the output is deterministic.
- The debug page shows the four fixtures without overlaps and with readable parent–child lines in
  all four directions and all three edge styles.
- Changing the metrics visibly changes the layout and never causes an overlap.
- A manual freeform fixture keeps its pins and reports deliberate overlaps.
- A 200-node tree lays out fast enough to feel instant.
- The layout module imports no DOM API; the measure callback is the only external input.
