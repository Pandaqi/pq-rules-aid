# M3 — Renderer and themes

> **Status:** done. SVG, themes, print, SVG export and PNG export are covered by unit and e2e tests.

**Goal:** draw a document and a layout as a beautiful SVG that looks native on pandaqi.com, on a neutral host page, and on paper — with images, icons and the line styles the host asks for.

**Time:** one day. **Depends on:** [M2](02-layout.md). **Unlocks:** [M4](04-interaction.md).

Part of the [roadmap](../../ROADMAP.md).

## The renderer is dumb

`render()` turns `doc + layout` into SVG nodes. It has no state, no listeners and no parser. All
interaction is added in M4. All measurements and waypoints come from M2.

```ts
interface RenderOptions {
  title?: string;             // accessible name and <title>
  description?: string;
  showStart?: boolean;        // default true
  shapes?: Record<string, (box: NodeBox) => string>;  // custom shape path data
  theme?: string;             // writes data-theme; CSS does the rest
  messages?: Partial<Messages>;
}

function render(doc: GraphDoc, layout: LayoutResult, options?: RenderOptions): SVGSVGElement;
```

The generic core uses the same function for org charts and flows. `GameTree` only supplies defaults
(shapes for action/decision/end, walk-related classes).

## Markup

```html
<svg class="pq-tree-svg" xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 900 640" role="group" aria-label="Taking a Turn">
  <title>Taking a Turn</title>
  <desc>A decision tree for one turn.</desc>
  <g class="pq-viewport">
    <g class="pq-groups">
      <g class="pq-group" data-group="setup">
        <rect .../><text ...>Setup</text>
      </g>
    </g>
    <g class="pq-edges">
      <g class="pq-edge" data-edge-from="turn" data-edge-to="roll" data-style="curve" data-dash="solid">
        <path class="pq-edge-path" d="..." pathLength="1"/>
        <path class="pq-edge-arrow" d="..."/>
        <g class="pq-edge-label" transform="translate(…)" hidden?">
          <rect .../><text>yes</text>
        </g>
      </g>
    </g>
    <g class="pq-nodes">
      <g class="pq-node pq-node--action is-start" data-node-id="turn" data-kind="action"
         data-shape="rounded" transform="translate(40 40)">
        <rect class="pq-node-shape" width="180" height="52"/>
        <text class="pq-node-text">
          <tspan x="14" y="…">Your turn</tspan>
          <tspan x="14" y="…">begins</tspan>
        </text>
      </g>
    </g>
  </g>
</svg>
```

- Use `layout.bounds` for the `viewBox`, with `padding` already included.
- Draw edges before nodes, so lines sit behind boxes.
- Every node and edge gets `data-*` attributes with its ID. M4 and the editor rely on them.
- Text is always inserted with `textContent` or `document.createTextNode`. Never `innerHTML` with
  user text. A shared tree must not be able to inject HTML. The same rule applies to image URLs:
  only the schemes allowed by M1 reach `<image>`.
- No roles or tab stops here; M4 adds them. The SVG gets one accessible name now.
- `pathLength="1"` lets M4 animate the draw-in with CSS only, without measuring path length.

## Shapes

| Kind / shape | Shape | Look |
| --- | --- | --- |
| `rounded` (action default) | Rounded rectangle, `rx=--pq-tree-radius` | Quiet card, 1 px border, soft shadow |
| `chamfer` (decision default) | Polygon with cut corners (10 px) | Clearly a fork, but text keeps its full width |
| `pill` (end default) | Capsule, `rx = h / 2` | Reads as an end at a glance |
| `ellipse` | Ellipse | For people/events in other presets |
| `diamond` | Diamond | Use only for short labels; long rules look bad |
| `none` | No shape | Bare text or an annotation |
| Custom | `shapes[name]` returns SVG path data from a box | A preset or host can add a shape without forking |

Do not use a true diamond as the only decision shape; it wastes width and makes long rule text ugly.

"End" is an extra class (`is-end`) on any node with no outgoing edges, not a separate kind. "Start"
is `is-start` plus a small accent dot outside the top-left corner and a ring.

Optional class tokens add a small left border or badge: `warn`, `tip`, `muted`. Keep the CSS for
those three; custom classes can be styled by the host page. Custom kinds get `pq-node--custom` and
`data-kind` and inherit the rounded shape unless `shape` says otherwise.

## Images and icons

A node can carry `image`, `icon`, `media` (`left`, `top`, `background`), `imageAlt`, `imageWidth`,
`imageHeight`.

- `left`: a square media box at the left, `imageHeight` or 64 px; text starts after
  `mediaWidth + mediaGap`. Icons default to 24 px.
- `top`: a banner above the text; default 96×48. The box grows by that height.
- `background`: the image covers the node, clipped to the shape, at 25% opacity under a theme
  overlay. The text must stay readable; use it for texture, not information.
- `icon` without `image`: one of the built-in SVG paths in `src/render/icons.ts` (`start`, `end`,
  `person`, `question`, `warning`, `info`, `check`, `cross`, `arrow`). No icon font, no dependency.
- `icon` with an image URL is rendered as a small `<image>`.
- Edge labels can carry an `icon` (built-in or URL) at 14 px, before the label text.

Accessibility:

- An image with `imageAlt` gets `role="img"` and `aria-label`; an empty alt is `aria-hidden="true"`
  (decorative). The node's aria-label includes the alt text when it is informative.
- The layout reserves media space, so images never overlap text. If an image has no explicit size,
  the controller re-runs the layout after it loads; until then the default box is used.

`<image>` never executes scripts. Still reject `javascript:` and unknown schemes in the parser; a
shared tree must not be able to phone home through a URL the host did not expect. Document CSP:
hosts that do not want remote images can use a `img-src` policy.

## Text

- Wrap in M2. Draw one `<tspan>` per line, with explicit `x` and `y`.
- Runs carry `font-weight="600"` for bold and `font-style="italic"` for italic. Everything else
  inherits from CSS.
- Font: `var(--pq-tree-font, "Raleway", ui-sans-serif, system-ui, sans-serif)`. The default
  `pandaqi` theme maps this to `--pq-font-body`; the neutral theme maps it to `system-ui`.
- Line height and padding must match `TextStyle` from M2. The controller reads the tokens once and
  passes them to both.
- Notes never go inside the box. They belong to the detail panel and the exported text outline.
- Heading text (`--pq-tree-font-heading`) is for the toolbar, walk bar and panel headings, not for
  every node. Node text is body copy.

## Edges

The layout returns waypoints. The renderer turns them into a path according to the edge style:

| Style | Path |
| --- | --- |
| `curve` (default) | A smooth cubic through the waypoints (Catmull-Rom to Bézier). |
| `orthogonal` | Right angles, with a `cornerRadius` (default 8 px) rounded turn. |
| `straight` | A polyline through the waypoints, no smoothing. |

- Dash: `solid`, `dashed`, `dotted`. CSS classes set `stroke-dasharray`; the arrowhead stays solid.
- Arrow: `end` default; `both` adds an arrow at the start; `none` removes it. Build the arrowhead as
  a real path from the last two points. Do not use SVG `<marker>`: CSS coloring and export are more
  reliable with a real path.
- Width: per-edge `width` attribute or `--pq-tree-edge-width`.
- Back edges are dashed and use the muted ink color by default. They are still easy to follow.
- Labels sit in a rounded pill (`rect` + `text`) at the layout's label position, centered, with the
  surface color as background. An optional `edgeIcon`/`route.icon` sits before the text; an image URL
  is rendered at 14 px. Full-size images belong in nodes. If the pill would cover the label text,
  trust the layout's midpoint; it is good enough.
- Multiple edges between the same nodes are spread by the layout's ports. No extra work here.
- Self-loops are a small loop on the right side, with the label on the outer edge.

## Groups

Draw `layout.groups` first, behind edges and nodes. A group is a rounded rect with a subtle surface,
a 1 px dashed border and a label in the top-left padding. It has `pointer-events: none` and no tab
stop; it is an annotation, not a node. If groups overlap, draw them in order; the borders still
read. No cluster layout, no moving nodes.

Tokens: `--pq-tree-group-bg`, `--pq-tree-group-border`, `--pq-tree-group-ink`.

## Themes: neutral by default, `pandaqi` included

A theme is an attribute plus CSS custom properties. No JS theme object, no re-render on switch.
The structural CSS uses only tokens; there are **no hard-coded brand colors** outside the theme
blocks. All chrome — toolbar, buttons, panel, walk bar, inputs, tooltips, error box, list view,
settings — uses the same tokens.

### Token contract

| Group | Tokens | Use |
| --- | --- | --- |
| Surfaces | `--pq-tree-surface`, `--pq-tree-surface-2`, `--pq-tree-overlay` | Page/card background, second surface, modal overlay |
| Ink | `--pq-tree-ink`, `--pq-tree-muted`, `--pq-tree-inverse` | Main text, secondary text, text on accent |
| Accent | `--pq-tree-accent`, `--pq-tree-accent-strong`, `--pq-tree-on-accent` | Start dot, decision border, active path |
| States | `--pq-tree-success`, `--pq-tree-warning`, `--pq-tree-danger`, `--pq-tree-focus` | Validation, warnings, focus ring |
| Node | `--pq-tree-node-bg`, `--pq-tree-node-border`, `--pq-tree-node-border-strong`, `--pq-tree-node-shadow`, `--pq-tree-decision-bg`, `--pq-tree-decision-border`, `--pq-tree-end-bg`, `--pq-tree-media-bg` | Node shapes and media |
| Edge | `--pq-tree-edge`, `--pq-tree-edge-muted`, `--pq-tree-edge-width`, `--pq-tree-edge-dash`, `--pq-tree-label-bg`, `--pq-tree-label-border` | Lines, labels, back edges |
| Group | `--pq-tree-group-bg`, `--pq-tree-group-border`, `--pq-tree-group-ink` | Visual group boxes |
| Type | `--pq-tree-font`, `--pq-tree-font-heading`, `--pq-tree-font-size`, `--pq-tree-line-height`, `--pq-tree-font-weight` | Node and chrome type |
| Metrics | `--pq-tree-rank-gap`, `--pq-tree-sibling-gap`, `--pq-tree-component-gap`, `--pq-tree-padding`, `--pq-tree-group-padding`, `--pq-tree-node-pad-x`, `--pq-tree-node-pad-y`, `--pq-tree-min-node-width`, `--pq-tree-max-node-width`, `--pq-tree-media-gap`, `--pq-tree-edge-gap`, `--pq-tree-label-gap`, `--pq-tree-radius`, `--pq-tree-radius-sm` | Layout and shape geometry |
| Chrome | `--pq-tree-toolbar-bg`, `--pq-tree-toolbar-ink`, `--pq-tree-button-bg`, `--pq-tree-button-hover`, `--pq-tree-panel-bg`, `--pq-tree-panel-border`, `--pq-tree-panel-ink` | All UI around the tree |
| Motion | `--pq-tree-duration`, `--pq-tree-ease` | Transitions and draw-in |

The list is deliberately semantic. A theme author changes about a dozen colors and three fonts; the
rest have sensible derived defaults. Do not add a token for a single button.

### `pandaqi` theme

`pandaqi` is the default and maps to the site's existing `--pq-*` tokens, with the actual Pandaqi
values as fallbacks. It therefore follows the site's light/dark mode automatically.

```css
.pq-tree[data-theme="pandaqi"] {
  --pq-tree-surface: var(--pq-page, #FAF5EA);
  --pq-tree-surface-2: var(--pq-surface-2, #F1E8D8);
  --pq-tree-overlay: var(--pq-overlay, rgb(48 43 53 / .55));
  --pq-tree-ink: var(--pq-text, #2F2A33);
  --pq-tree-muted: var(--pq-text-muted, #5F585E);
  --pq-tree-inverse: var(--pq-text-inverse, #FBF7EE);
  --pq-tree-accent: var(--pq-primary, #7954A3);
  --pq-tree-accent-strong: var(--pq-primary-strong, #5F3F84);
  --pq-tree-on-accent: var(--pq-on-primary, #FFFFFF);
  --pq-tree-success: var(--pq-success, #3E7A4C);
  --pq-tree-warning: var(--pq-warning, #8A5A0B);
  --pq-tree-danger: var(--pq-error, #A03A3A);
  --pq-tree-focus: var(--pq-focus, #6B3FA0);
  --pq-tree-node-bg: var(--pq-surface, #FFFDF7);
  --pq-tree-node-border: var(--pq-border, #D9D0BE);
  --pq-tree-node-border-strong: var(--pq-border-strong, #B9AD99);
  --pq-tree-node-shadow: var(--pq-shadow-1, 0 1px 2px rgb(74 58 30 / .10), 0 2px 6px -3px rgb(74 58 30 / .10));
  --pq-tree-decision-bg: var(--pq-surface-2, #F1E8D8);
  --pq-tree-decision-border: var(--pq-primary, #7954A3);
  --pq-tree-end-bg: var(--pq-surface, #FFFDF7);
  --pq-tree-media-bg: var(--pq-surface-3, #E7DAC2);
  --pq-tree-edge: var(--pq-text-muted, #5F585E);
  --pq-tree-edge-muted: var(--pq-border-strong, #B9AD99);
  --pq-tree-label-bg: var(--pq-surface, #FFFDF7);
  --pq-tree-label-border: var(--pq-border, #D9D0BE);
  --pq-tree-group-bg: var(--pq-surface-2, #F1E8D8);
  --pq-tree-group-border: var(--pq-border, #D9D0BE);
  --pq-tree-group-ink: var(--pq-text-muted, #5F585E);
  --pq-tree-font: var(--pq-font-body, Raleway, "Trebuchet MS", Helvetica, sans-serif);
  --pq-tree-font-heading: var(--pq-font-heading, Dosis, "Trebuchet MS", Helvetica, sans-serif);
  --pq-tree-radius: var(--pq-r-md, 0.75rem);
  --pq-tree-radius-sm: var(--pq-r-sm, 0.4rem);
  --pq-tree-toolbar-bg: var(--pq-surface, #FFFDF7);
  --pq-tree-toolbar-ink: var(--pq-text, #2F2A33);
  --pq-tree-button-bg: var(--pq-surface-2, #F1E8D8);
  --pq-tree-button-hover: var(--pq-surface-3, #E7DAC2);
  --pq-tree-panel-bg: var(--pq-surface, #FFFDF7);
  --pq-tree-panel-border: var(--pq-border, #D9D0BE);
  --pq-tree-panel-ink: var(--pq-text, #2F2A33);
  --pq-tree-duration: var(--pq-t-base, 180ms);
  --pq-tree-ease: var(--pq-ease, cubic-bezier(.2, .7, .3, 1));
}
```

Do not include an automatic `prefers-color-scheme` block that overrides these variables. On
pandaqi.com, `html[data-display-mode="dark"]` changes `--pq-page`, `--pq-text` and friends; the tree
follows. On a standalone page, the host can add the same `--pq-*` tokens or use `neutral`.

### `neutral` theme

`neutral` is the safe fallback when a theme name is unknown, and the base for a host that wants to
style everything itself. It uses CSS system colors, so it adapts to the OS light/dark setting
without a media query:

```css
.pq-tree[data-theme="neutral"] {
  --pq-tree-surface: transparent;
  --pq-tree-surface-2: ButtonFace;
  --pq-tree-ink: CanvasText;
  --pq-tree-muted: GrayText;
  --pq-tree-accent: Highlight;
  --pq-tree-accent-strong: Highlight;
  --pq-tree-on-accent: HighlightText;
  --pq-tree-focus: Highlight;
  --pq-tree-success: CanvasText;
  --pq-tree-warning: CanvasText;
  --pq-tree-danger: CanvasText;
  --pq-tree-node-bg: Canvas;
  --pq-tree-node-border: GrayText;
  --pq-tree-node-border-strong: CanvasText;
  --pq-tree-decision-bg: Canvas;
  --pq-tree-decision-border: Highlight;
  --pq-tree-end-bg: Canvas;
  --pq-tree-media-bg: ButtonFace;
  --pq-tree-edge: GrayText;
  --pq-tree-edge-muted: GrayText;
  --pq-tree-label-bg: Canvas;
  --pq-tree-label-border: GrayText;
  --pq-tree-group-bg: ButtonFace;
  --pq-tree-group-border: GrayText;
  --pq-tree-group-ink: CanvasText;
  --pq-tree-font: system-ui, sans-serif;
  --pq-tree-font-heading: system-ui, sans-serif;
  --pq-tree-node-shadow: none;
  --pq-tree-radius: 8px;
  --pq-tree-radius-sm: 4px;
  --pq-tree-toolbar-bg: Canvas;
  --pq-tree-toolbar-ink: CanvasText;
  --pq-tree-button-bg: ButtonFace;
  --pq-tree-button-hover: ButtonFace;
  --pq-tree-panel-bg: Canvas;
  --pq-tree-panel-border: GrayText;
  --pq-tree-panel-ink: CanvasText;
}
```

The tree host starts with `data-theme="pandaqi"`; an unknown name logs one warning and falls back
to `neutral`. Set `data-theme` on the `.pq-tree` host, not on `<html>`; two trees on one page may
use different themes.

### Chrome

The base structural block sets `.pq-tree { container-type: inline-size; position: relative; }`;
the container queries in M4 target this host, not the viewport. Every control is a real HTML element
with a token-driven style:

- Toolbar: `role="toolbar"`, `--pq-tree-toolbar-bg`, buttons with `--pq-tree-button-bg`,
  `:hover`, `:focus-visible` using `--pq-tree-focus`.
- Panel/detail card: `--pq-tree-panel-bg`, border, ink.
- Walk bar: surface, ink, accent for the current choice.
- Inputs and selects: panel colors; native controls are fine.
- Error box: `--pq-tree-danger` border, surface background.
- List view: node rows with the same classes and tokens.

No component may write an inline color. The class + tokens pattern is the whole theming API.

## Print

One page per tree in v1. This is enough for a turn tree. Say so in the docs.

- A `Print` button calls `printTree(container, svg, direction)`.
- It computes the printable box: A4 with 10 mm margins, portrait for `down`/`up`, landscape for
  `left`/`right`. At 96 dpi that is about 718×1047 px or 1047×718 px.
- `scale = min(pageW / svgW, pageH / svgH, 1)`. Set the SVG's width and height in mm for the print
  pass, add `pq-printing` to the container, inject `@page { size: A4 portrait|landscape; margin: 10mm }`
  into a temporary `<style>`, call `window.print()`, and clean up on `afterprint`.
- If `scale < 0.55`, show a hint before printing: "Large tree. Print on A3 or use landscape."
  Do not silently print something unreadable.
- Print CSS: force the print palette (`--pq-tree-surface: #fff; --pq-tree-ink: #000;
  --pq-tree-node-bg: #fff; --pq-tree-edge: #000; --pq-tree-group-bg: transparent;
  --pq-tree-group-border: #000; --pq-tree-group-ink: #000; --pq-tree-node-shadow: none`), hide the
  toolbar and panel, remove shadows and background images, and avoid page breaks inside the SVG. Do
  not print hover states. The print override lives after the theme blocks so it wins even for
  `neutral` and a custom theme.

## Export

| Format | How | Notes |
| --- | --- | --- |
| `.gametree` | `stringify(doc)` + download | Always available, even for a `src` file. |
| `.svg` | Clone the SVG, inline computed paints, fonts and geometry, add `xmlns` | Self-contained for text; external images may stay external. |
| `.png` | SVG → `Image` → canvas at 2× → `toBlob` | Transparent or surface background, max 4096 px. |

For SVG and PNG, inline the computed values for `fill`, `stroke`, `stroke-width`, `stroke-dasharray`,
`opacity`, `font-family`, `font-size`, `font-weight`, `font-style` and `rx` on every element. Resolve
the CSS variables to their computed values. Also set the background rect. This avoids depending on
`style.css` in the exported file.

Images:

- Same-origin or `data:` images can be inlined as data URLs for a truly self-contained SVG.
- Cross-origin images may taint the PNG canvas. Catch the `SecurityError`, keep the SVG download
  working and show a short message: "PNG blocked by a remote image; use SVG." Do not add a CORS
  proxy.
- A custom web font may fall back to the system font in PNG export. Use a system stack for
  print-quality output, or accept the fallback. Do not embed font files in v1.

Name files from the slug of `meta.title`, e.g. `taking-a-turn.svg`.

## Toolbar and print helper

The toolbar belongs to M4; the renderer only provides the SVG and the print helper.

- `src/render/print.ts` exports `printTree(container, svg, direction)`.
- The controller wires a Print button to it. `@media print` hides the toolbar and panel.
- `toolbar: false` is an M4 option. The renderer knows nothing about chrome.

## Steps

- [ ] Write `src/render/render.ts` with nodes, text runs, edges, arrowheads and labels.
- [ ] Write the six shapes, the start marker and the custom-shape hook.
- [ ] Write media: left/top/background images, built-in icons, edge icons, alt handling.
- [ ] Write `pathFromPoints` for curve/orthogonal/straight, with corner rounding and dashes.
- [ ] Write `src/theme/style.css` with the token contract, `pandaqi`, `neutral`, chrome and print.
- [ ] Make `examples/render.html`: fixtures × themes × edge styles, plus a print button.
- [ ] Write SVG export with computed-style and variable inlining.
- [ ] Write PNG export (canvas, 2×, background, size cap, image taint warning).
- [ ] Add the small toolbar and `printTree`.
- [ ] Check the page with a keyboard and with the browser's 200% zoom.
- [ ] Check `pandaqi` light and dark on a page that defines the real `--pq-*` tokens.

## Tests

- happy-dom: node count, edge count, classes, `data-node-id`, start marker, decision shape, label
  pills, `<title>`/`<desc>`.
- A custom kind gets `pq-node--custom` and `data-kind`, not a made-up class.
- An explicit `shape` and a preset `shapes` function produce the expected path.
- Text with `<script>` stays literal text; no element is created.
- Images with `imageAlt` get an accessible label; decorative images are hidden; a bad URL never
  reaches the DOM.
- Edge classes for curve/orthogonal/straight, solid/dashed/dotted, end/both/none; arrowheads are
  paths, not markers. An edge icon renders before the label text.
- Group boxes render behind edges, have a visible label, and are not focusable or tabbable.
- Each theme attribute sets the expected CSS variables (read the stylesheet, not the computed style,
  in happy-dom). `pandaqi` maps `--pq-tree-accent` to `var(--pq-primary)`; `neutral` uses system
  colors.
- The chrome selectors use only tokens: a grep test fails on a hard-coded hex outside the theme
  blocks (allow `#fff`/`#000` in the print block).
- SVG export contains `xmlns`, a background rect, resolved colors and no `<style>` dependency.
- Print: Playwright `emulateMedia({ media: "print" })`; toolbar is hidden, the SVG is visible, the
  print palette is applied, the print class is applied.
- A 200-node render completes; print the time (soft check).
- No console errors on `examples/render.html`.

## Cut line

- No automatic dark mode in the library; the host's `--pq-*` tokens decide.
- No per-node colors. Classes plus CSS are enough; a host can add `data-*` selectors.
- No font embedding, no icon fonts.
- No multi-page print and no PDF library.
- No layout morph animation in the renderer. M4 owns the small motion layer.
- No cluster/swimlane layout; group boxes are visual annotations behind the graph.
- No SVG filters/shadows beyond the token; print removes shadows anyway.

## Done when

- The fixtures look good in `pandaqi` (light and dark) and `neutral` on the manual page. This is a
  visual check; look at it.
- The tree on a page with the real Pandaqi tokens is indistinguishable from the site's other UI. If
  it is not, fix the mapping, not the site.
- Images and icons sit inside nodes without overlap at every direction and edge style.
- Print preview fits one page for a normal tree and shows the large-tree hint for the wide fixture.
- Exported SVG opens correctly in a browser and in Inkscape.
- Exported PNG has crisp text at 2×; a cross-origin image shows the documented message, not a crash.
- All renderer tests pass and the renderer imports no parser or interaction code.
