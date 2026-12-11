# M8 — Generality proof

> **Status:** done. The three demos pass e2e at desktop and 360 px, and axe finds no serious issues.

**Goal:** prove — with running pages, not promises — that the core is a flexible diagram engine and not a game-tree-only renderer. Fix any missing seam here, before the release, not after.

**Time:** one to one and a half days. **Depends on:** [M3](03-renderer.md), [M5](05-integration.md), [M6](06-editor.md), [M7](07-gallery.md). **Unlocks:** [M9](09-release.md).

Part of the [roadmap](../../ROADMAP.md).

## The test

Build three diagrams that are **not game trees**, using the public core entry:

```ts
import { Diagram } from "@pandaqi/pq-gametrees/core";
import type { Direction, EdgeStyle, GraphDoc, LayoutEngine, Messages, NodeBox, Preset } from "@pandaqi/pq-gametrees/core";
```

Rules for this milestone:

- No demo imports `GameTree`, the rulebook adapter or the editor. The process-flow demo uses the
  generic `parse()` entry from `@pandaqi/pq-gametrees/parser` to prove custom kinds; the org chart
  and lore graph use hand-built `GraphDoc` objects and no parser.
- No demo patches the core with a game-specific branch. If a demo needs a field, add it to the
  generic model or the preset contract and re-run the affected tests.
- No new dependency. No new core layout engine unless the demo proves the interface is unusable.
- The three demos are examples, not gallery pages. The gallery stays a game-tree product.

## Demo 1 — Org chart

`examples/generality/org.html`

- Top-down, 12 nodes, three levels, one person with two managers (a merge, not a tree).
- Two departments drawn as visual group boxes; the boxes do not affect ranking.
- `GraphDoc` built by hand; no parser.
- Each node: `kind: "person"`, `shape: "rounded"`, a shared 64×64 avatar image (one local
  `examples/generality/avatar.svg`), role text, and an `icon` for "remote" or "lead".
- Edges: straight/curve, solid, no labels. Parent/child roles are not assumed; the graph is generic.
- `pandaqi` theme; the page's shell uses the site tokens. This proves a non-game graph can look
  native without a custom theme.
- Fit at 1440 px and 320 px; the chart pans/zooms. On a phone, the list view is the readable fallback.

Pass: no overlaps at any direction, images reserve space, the merge renders without a fake parent,
and the core bundle contains no game-parser strings.

## Demo 2 — Process flow

`examples/generality/flow.html`

- Left-to-right (`direction: "right"`), orthogonal edges with rounded corners, one dashed exception
  path and one loop back to "Review".
- A custom theme block in the page (`data-theme="blueprint"`), proving that a host can retheme the
  chrome and the graph with CSS only. It is not shipped as a built-in theme.
- Custom kinds: `step`, `decision`, `document`, `system`, each styled with `data-kind`.
- Explicit ports (`fromPort`, `toPort`) on the loop; one edge icon on the exception path; a long
  90-character node wraps instead of overflowing; a top image banner on one node.
- One custom shape, `tag`, supplied through the `shapes` option (a path function, about 15 lines).
- Parsed from `.gametree` text with `parse()` from `@pandaqi/pq-gametrees/parser` and mounted with
  `Diagram`, **not** `GameTree`. This proves the parser/model is usable without the game preset and
  that custom kinds survive.
- No walk button: the flow preset has `features.walk: false`.

Pass: the loop is readable, the dashed exception does not cross a box, the edge icon appears, the
custom shape is used, the custom theme affects the toolbar and panel, and a node with an image does
not overlap its text.

## Demo 3 — Lore graph

`examples/generality/lore.html`

- Manual layout: every node has an `x`/`y`; `layout.engine: "manual"`. This is a connected diagram,
  not a tree: cycles, multiple roots, a self-loop and a long dashed "rival" edge.
- Curved edges, edge labels and edge icons; a 120×120 portrait image on two characters; a
  `background` media texture on one location node.
- A custom dark theme (`data-theme="lore"`) and a **Dutch** message bundle (`nl`) passed through
  `locale`/`messages`. This proves localization is a seam, not a hard-coded toolbar.
- Two factions drawn as visual group boxes, proving the same group annotation on a manual graph.
- Hand-built `GraphDoc`; no parser.
- The page includes a "Reset layout" button that re-runs the manual engine from the pins, and a
  "Fit" button. The settings panel still works; changing font size/padding updates the graph.

Pass: pins are honored, the Dutch strings appear in the toolbar/panel/walk strings (no walk here,
but the panel), the dark theme is readable, and the graph has no accidental overlap. A deliberate
overlap fixture is reported by `findOverlaps`, not moved.

## The preset contract

The core accepts a preset; the `Preset` type and `src/presets/game-tree.ts` exist from M0, so M4
compiles. `GameTree` is the built-in game preset. A host can make a small one without a registry:

```ts
interface PresetDefaults {
  theme?: string;
  direction?: Direction;
  edgeStyle?: EdgeStyle;
  fontSize?: number;
  maxNodeWidth?: number;
  rankGap?: number;
  siblingGap?: number;
  padding?: number;
  motion?: "auto" | "full" | "reduced" | "none";
  locale?: string;
}

interface Preset {
  id: string;
  defaults?: PresetDefaults;
  shapes?: Record<string, (box: NodeBox) => string>;
  icons?: Record<string, string>;
  messages?: Partial<Messages>;
  features?: { walk?: boolean; rulebook?: boolean };
}

const flowPreset: Preset = {
  id: "flow",
  defaults: { direction: "right", edgeStyle: "orthogonal" },
  features: { walk: false }
};

new Diagram(el, { doc, preset: flowPreset });
```

`PresetDefaults` is deliberately small: it cannot carry a document, a parser, a measure function or
an event handler. A preset is presentation defaults, shapes and messages, not a second application.

`GameTree` is `new Diagram(el, { ...options, preset: gameTreePreset })` with `features.walk: true`,
plus `setText` and the rulebook defaults. The game parser is **not** part of the core; it is
imported by the game preset wrapper and by `GameTree`. A custom preset can bring its own parser or
use a hand-built `GraphDoc`. The type is not introduced in this milestone; it exists from M0.

The other seams, all exercised above:

| Seam | API | Demo |
| --- | --- | --- |
| Layout | `layout.engine` is a `LayoutEngine` function; `"layered"`, `"manual"` built in | Org (layered), lore (manual) |
| Edge path | `EdgeStyle` per edge; `route`/`pathFromPoints` for a custom path | Flow (orthogonal/dashed), lore (curve) |
| Shape | `preset.shapes` or `render.shapes`; `shape` per node | Flow (`tag`) |
| Theme | `data-theme` + CSS variables; no JS object | Flow (`blueprint`), lore (`lore`) |
| Messages | `locale` + `messages` object | Lore (Dutch) |
| Media | `image`, `icon`, `media`, sizes, alt | Org (avatars), flow (edge icon), lore (portraits) |
| Preset | `Preset` object; `features` | Flow (no walk), game (walk) |

## Custom layout engine check

`examples/generality/radial.ts` is a 60-line engine used by a unit test, not a fourth page. It
places nodes on rings by BFS depth, returns `LayoutResult`, and proves the interface is enough for a
non-layered layout. If this needs a core change to work, that change is the milestone's real result.
The engine is not shipped in `src/`.

## The flexibility audit, updated

| Requirement | Proved by | Still out of scope |
| --- | --- | --- |
| Retheming all chrome | Flow custom theme; lore dark theme; pandaqi/neutral | A theme marketplace |
| Decide layout flow | Org (down), flow (right), lore (manual), radial test | Force-directed layout |
| Lines/connections | Flow orthogonal/dashed/ports/loop; lore curve/labels | Edge bundling, full label solver |
| Localization | Lore Dutch; long-string test in M4 | Community translations |
| Images/icons | Org avatars/icons; flow banner/edge icon; lore portraits | Image upload, cover art |
| Responsive | All three at 320/768/1440 | Native mobile apps |
| Animations | M4 transitions/draw-in/reduced motion | Layout morphing |
| Connected diagrams | Flow loop; lore cycles/self-loop/multiple roots | Cluster ranking/swimlanes (group boxes are in) |
| Huge graphs | 200-node test | 1000+ nodes, virtualization |
| Free arbitrary rotation | Four directions | Rotated text/hit-testing |

Group boxes are in: M2 computes them from the final node boxes and M3 draws them behind the graph.
They are visual only; cluster ranking/swimlanes remain out of scope. The org chart (departments) and
lore graph (factions) prove the label, the box and the "no ranking change" rule. A cluster engine is
a later patch, not a release blocker.

## Tests

- Architecture: `dist/core.js` does not export or import `GameTree`, `parse` or `Rulebook`, and
  contains no game-preset branch. `src/core.ts` does not import `src/parser`,
  `src/presets/game-tree`, `src/rulebook` or `src/editor`. Walk mode lives in the core but is only
  enabled by a preset's `features.walk`; the core need not hide the walk strings.
- Org: no box overlaps; the merge has two incoming edges; images reserve space; the two department
  boxes contain their members and do not change ranks; all four directions lay out; 320 px is
  pannable and the list is readable.
- Flow: the parsed custom kinds survive; the loop uses explicit ports; the dashed edge is dashed;
  the edge icon is present; the custom shape path is present; the custom theme changes the toolbar
  background.
- Lore: pinned positions are within 1 px; `findOverlaps` reports a deliberate overlap; the faction
  boxes contain their members; the Dutch strings appear; the custom theme's text has 4.5:1 contrast
  (measure the tokens).
- Radial engine: returns the expected ring positions for a small fixture; the controller uses it.
- No demo imports the editor or rulebook adapter. The three pages have no console errors and no
  failed own-asset requests.
- axe on the three pages: no serious or critical issues.
- Performance: 200 nodes in the org chart still lays out under 30 ms (soft check).
- Bundle sizes: record `dist/core.js` and `dist/index.js` gzipped. Target 25 KB and 30 KB; report,
  do not fail.

## Steps

- [ ] Verify the M0 `Preset` contract and `src/presets/game-tree.ts`; M4 already accepts
      `preset?: Preset`. Do not move this split into M8.
- [ ] Confirm the controller applies preset defaults, shapes, icons and messages. Add a missing
      `PresetDefaults` field only if a demo proves it.
- [ ] Build `examples/generality/org.html` from a hand-written `GraphDoc`.
- [ ] Build `examples/generality/flow.html` from `.gametree` text, with the custom theme and shape.
- [ ] Build `examples/generality/lore.html` with manual positions, Dutch messages and the dark theme.
- [ ] Add the radial engine and its unit test.
- [ ] Run the architecture test and the three pages; fix the core seams the demos expose.
- [ ] Add `docs/guide/core.md` (M9) with the preset table and the two shortest examples.
- [ ] Re-run M2–M4 checks after any core change. Do not close the milestone on a red check.

## Cut line

- No swimlane/cluster ranking in v1; group boxes are visual annotations only.
- No new built-in theme beyond `pandaqi` and `neutral`; the demos define their own.
- No new core layout engine; the radial engine is an example.
- No gallery pages for the demos and no marketing screenshots.
- No new dependency, no animation framework, no diagram editor for arbitrary graphs.
- Do not redesign the game tree. This milestone proves the core; the product stays the game tree.

## Done when

- All three demos run from `./core` and look good at 320 px and 1440 px. This is a visual check;
  look at them.
- The org chart, process flow and lore graph use different layouts, themes, line styles and media.
- The Dutch lore page proves the message seam.
- The architecture test proves the core has no game preset/parser/rulebook/editor dependency.
- The flexibility audit has a running proof for every v1 row, and the out-of-scope rows are explicit.
- No core change was needed that is not covered by a test in M2–M4.
