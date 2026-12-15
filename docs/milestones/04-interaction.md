# M4 — Interaction

> **Status:** done. Keyboard, zoom, settings, panels and the axe checks pass in e2e.

**Goal:** turn the drawing into something you want to touch. Hover for detail, trace a path, walk a turn, zoom, pan, rotate the layout, tune the visuals, and use it with a keyboard and a screen reader.

**Time:** one day. **Depends on:** [M3](03-renderer.md). **Unlocks:** [M5](05-integration.md), [M6](06-editor.md).

Part of the [roadmap](../../ROADMAP.md).

## Controller

`Diagram` lives in `src/interact/controller.ts`; `src/core.ts` re-exports it. `RulesAid` is the
preset wrapper that enables walk mode and supplies rulebook defaults. It is the one object a page
needs:

```ts
interface ViewOptions {
  doc?: GraphDoc;
  theme?: string;                  // default "pandaqi"
  direction?: "down" | "right" | "up" | "left";
  mode?: "read" | "walk";
  view?: "tree" | "list";
  toolbar?: boolean;
  settings?: boolean;              // show the display settings button
  locale?: string;                 // default "en"
  messages?: Partial<Messages>;
  motion?: "auto" | "full" | "reduced" | "none";
  layout?: Partial<LayoutOptions>;
  preset?: Preset;                 // defaults, shapes, icons and feature flags; defined in M0
  onNodeClick?: (node: GraphNode) => void;
}

interface RulesAidOptions extends ViewOptions {
  text?: string;
  src?: string;
  rulebook?: boolean;
}

class Diagram {
  constructor(container: HTMLElement, options: ViewOptions);
  setDoc(doc: GraphDoc): void;
  getDoc(): GraphDoc;
  // RulesAid adds setText(text): ParseResult and load(src).
  setMode(mode: "read" | "walk"): void; // "edit" only via the editor entry
  setTheme(theme: string): void;
  setDirection(direction: Direction): void;
  setLocale(locale: string, messages?: Partial<Messages>): void;
  setMessages(messages: Partial<Messages>): void;
  setLayoutOptions(patch: Partial<LayoutOptions>): void;
  getSettings(): ViewSettings;
  setSettings(patch: Partial<ViewSettings>): void;
  select(id: NodeId | null): void;
  getSelection(): NodeId | null;
  render(): void;
  fit(options?: { maxScale?: number }): void;
  focusNode(id: NodeId): void;
  play(from?: NodeId): void;
  stop(): void;
  print(): void;
  downloadSVG(): void;
  downloadPNG(): Promise<void>;
  destroy(): void;
  on(event: "nodeclick" | "walkstep" | "walkend" | "change" | "settings", fn: (data: any) => void): () => void;
}
```

The controller owns `doc`, `layout`, `svg`, `measure`, the interaction state, settings and the
toolbar. `Preset` is defined in M0's core types; the core uses it for defaults, shapes, icons,
messages and feature flags. `RulesAid` is the built-in game preset. It re-renders only when the document, theme, direction or a layout metric changes. Hover,
selection and walk steps only toggle classes. That keeps a 200-node tree smooth.

`ViewSettings` is the serializable subset: `{ theme, direction, fontSize, maxNodeWidth, rankGap,
siblingGap, padding, edgeStyle, motion, locale }`. It is what the settings panel edits and what is
stored in `localStorage`.

## State

```ts
type Mode = "read" | "walk";       // "edit" is only entered by the editor entry point

interface State {
  mode: Mode;
  view: "tree" | "list";
  selected: NodeId | null;
  path: NodeId[];                  // start → selected, or the walk route
  walk: { current: NodeId; history: NodeId[] } | null;
  zoom: number;                    // 0.2 .. 3
  pan: { x: number; y: number };
  userZoomed: boolean;
  direction: Direction;
  theme: string;
  locale: string;
  motion: "full" | "reduced" | "none";
  settingsOpen: boolean;
}
```

One state object, one `setState(patch)` that applies classes and updates the panel. No framework, no
virtual DOM.

## Read mode

- **Hover or focus** a node: raise it (`is-hover`), show the detail card with the full text, the
  image/icon, the note and (if bound) a rule link. Do not move the layout.
- **Click** a node: select it. Compute the shortest path from the start with BFS. Add `is-path` to
  every node and edge on that path and `is-dim` to the rest. Show the path as a breadcrumb in the
  panel. Click empty space or press Escape to clear.
- **Click an edge label**: same as selecting the target node. Labels are small; make the hit area a
  transparent rect around the pill. Edge labels are also listed in the detail card for a keyboard
  path.
- **Start badge**: a "Start here" button in the panel starts walk mode from the selected node.
- Decision nodes show their labels at all times; the detail card lists the outcomes as buttons.

## Views

- Tree is the default.
- List shows the same graph as an indented, scrollable list. It is the accessible outline (below)
  made visible: node text, kind, media alt, note summary and labeled edges as nested items. Click a
  row to select that node; switching back to Tree focuses it.
- The toolbar has two buttons, Tree and List, with `aria-pressed`.
- Print always uses the tree. The print stylesheet hides the list and shows the SVG.

Only one view is active at a time. Set `inert` on the hidden one, so its rows and nodes are not tab
stops. The outline uses a visual clip, never `display: none`. Play switches to Tree.

## Walk mode

This is the killer feature for a first-time player. Keep it obvious.

1. `play()` starts at `meta.start` (or the given node). Add `is-current` to that node and scroll it
   into view inside the viewport (pan only, not the page).
2. The bottom bar shows the current text, the image/icon, the note, and one button per outgoing edge.
   The button text is the edge label, or "Continue" for a single unlabeled edge, or the target text
   when there is no label.
3. Choosing an edge: add it to the path, move `is-current`, push the old node on the history stack,
   announce the new node through `aria-live="polite"`.
4. A node with no outgoing edges: show "End of this path", plus Back and Start over.
5. Back pops the history and removes the last path segment. Start over resets to the start node.
6. Exit returns to read mode with the selection on the current node.
7. `on("walkstep", …)` fires with `{ node, edge, path }` so a host page can react.

Respect `prefers-reduced-motion`: no smooth pan and no pulsing current-node ring when it is set.

## Pan, zoom and rotate

- Transform one `<g class="pq-viewport">`: `translate(pan) scale(zoom)`. The graph itself never
  changes on zoom.
- Zoom buttons: 0.8× / 1.25× steps. Fit: `min(containerW / boundsW, containerH / boundsH, 1)`,
  centered, with `padding` already in the bounds. Reset: fit and clear pan. Min 0.2, max 3.
- Mouse drag on the background pans. Do not start a pan on a node; that click selects.
- Ctrl/Cmd + wheel zooms around the pointer. A plain wheel scrolls the page. Never hijack the page
  scroll; this is an embed, not a full-screen app.
- Touch: the page scrolls normally (`touch-action: pan-y`). A fullscreen button expands the tree into
  a fixed overlay. In fullscreen, two-finger pan and pinch zoom work (`touch-action: none`). This
  avoids trapping the page on mobile with a simple one-finger drag.
- **Rotate** cycles `down → right → up → left → down`, re-runs the layout and fits. Text stays
  upright. Keyboard shortcut `R`. This is the answer to "rotating" without a rotated, unreadable
  canvas; a host that wants free rotation can apply its own CSS transform.
- ResizeObserver: re-read the responsive tokens; if a metric changed, re-layout and fit. Refit on
  container resize only if `userZoomed` is false. Set `userZoomed` on any manual zoom or pan.
- On direction or settings change, keep the selected node centered if it was visible; otherwise fit.

## Responsive chrome

The tree fits any width; the chrome adapts. The host is a size container
(`.pq-tree { container-type: inline-size; }` in the base stylesheet), so the queries target the
component, not the viewport; two trees on one page can collapse at different widths.

- Container queries on `.pq-tree`: below 640 px, the toolbar groups icons and hides text labels
  (accessible names remain); below 520 px, the detail card becomes a bottom sheet (max 45% of the
  viewport, scrollable) and the walk bar stacks its buttons.
- The settings panel is a right panel above 720 px and a bottom sheet below it.
- At 320 px the tree is still usable: fit, zoom, pan and the list view. No horizontal page scroll.
- The page's scroll is never trapped; only the fullscreen overlay uses `touch-action: none`.
- The SVG `viewBox` is the layout bounds; the `<svg>` is `width: 100%; height: 100%` inside a host
  with an explicit height (default 560 px, overridable by CSS or the `height` attribute).

## Display settings

A small "Display" button in the toolbar opens a panel. It is part of the core, not the editor,
because the brief wants pages to be configurable without entering edit mode.

| Control | Writes |
| --- | --- |
| Theme | `data-theme`, `--pq-tree-*` if a custom theme is supplied |
| Direction | `down`/`right`/`up`/`left`, re-layout + fit |
| Font size | `--pq-tree-font-size` (11–22 px), re-layout |
| Max node width | `--pq-tree-max-node-width` (140–360 px), re-layout |
| Rank gap | `--pq-tree-rank-gap` (24–120 px), re-layout |
| Sibling gap | `--pq-tree-sibling-gap` (12–80 px), re-layout |
| Padding | `--pq-tree-padding` (8–64 px), re-layout + fit |
| Edge style | default for edges without an explicit style; re-render |
| Motion | `auto`/`full`/`reduced`/`none` |
| Locale | `en` plus host-supplied locales; updates all UI text and `lang` |
| Reset | restore the document/theme defaults |

- Every control has a `<label>` and a visible value. Changes apply live (debounced 120 ms for
  sliders). Settings persist per `docKey` (the `src` URL or a hash of the text) in
  `localStorage["pq-rules-aid:settings:<key>"]`.
- Settings never modify the document. If the author wants the defaults to travel with the file, they
  put `theme`, `direction`, `locale` and `motion` in the front matter; those are the initial values.
- A `settings: false` option hides the button but leaves the API.
- The editor reuses this panel and adds document-level controls; there is only one settings UI.

## Localization

Every UI string goes through `src/i18n`. No component hard-codes English.

```ts
interface Messages {
  "toolbar.fit": string;
  "toolbar.zoomIn": string;
  "toolbar.zoomOut": string;
  "toolbar.rotate": string;
  "toolbar.fullscreen": string;
  "toolbar.play": string;
  "toolbar.print": string;
  "toolbar.display": string;
  "toolbar.tree": string;
  "toolbar.list": string;
  "settings.title": string;
  "settings.theme": string;
  "settings.direction": string;
  "settings.fontSize": string;
  "settings.maxNodeWidth": string;
  "settings.rankGap": string;
  "settings.siblingGap": string;
  "settings.padding": string;
  "settings.edgeStyle": string;
  "settings.motion": string;
  "settings.locale": string;
  "settings.reset": string;
  "walk.continue": string;
  "walk.end": string;
  "walk.back": string;
  "walk.restart": string;
  "walk.exit": string;
  "panel.close": string;
  "panel.note": string;
  "panel.rule": string;
  "panel.incoming": string;      // "{count} paths lead here"
  "panel.trace": string;
  "panel.outcomes": string;
  "empty.title": string;
  "empty.body": string;
  "error.fetch": string;
  "error.parse": string;
  "print.large": string;
  "export.svg": string;
  "export.png": string;
  "a11y.tree": string;           // "{title}. {count} nodes."
  "a11y.node": string;           // "{text}. {kind}. {count} outcomes."
  "a11y.edge": string;           // "Go to {text}. {label}"
  "a11y.path": string;           // "Path from {start} to {end}"
}
```

- `t(key, params)` replaces `{name}` placeholders. Missing keys fall back to English and log once in
  development.
- `locale` sets the host's `lang` (unless the host already has one) and `dir` (`ltr`/`rtl`, from the
  locale or an explicit `dir` option). Use CSS logical properties for the chrome. The graph's
  direction is semantic (`down`/`right`/…) and is not mirrored by `dir`.
- Parser diagnostics carry a stable `code` and English `message`; `formatDiagnostic(diagnostic,
  messages)` returns the localized text used by the detail/error panel. The parser doesn't import
  DOM.
- Built-in locales: `en` only in v1. A locale is a plain object; a host can pass `nl` or any other
  bundle without a code change. M8 proves this with a Dutch demo and a 30%-longer pseudo-locale.
- No i18n library, no plural rules engine. Counts use `Intl.NumberFormat(locale)`; the few strings
  are phrased to avoid plural complexity or use `{count} nodes` (acceptable in English/Dutch).
- Test at 320 px with long Dutch/German strings; the toolbar must wrap or collapse, not clip.

## Motion

- `motion: "auto"` follows `prefers-reduced-motion`. `full` forces motion, `reduced` keeps only
  opacity changes, `none` disables all transitions. Listen to `matchMedia` changes live.
- Selection, hover, path highlight and panel open use `--pq-tree-duration` and `--pq-tree-ease`.
- Walk mode pans smoothly (400 ms) unless reduced; it never animates the page scroll.
- An optional draw-in: edges use `pathLength="1"` and a 180 ms `stroke-dashoffset` transition; nodes
  fade/translate 4 px, staggered by rank up to 300 ms. It runs once after the first render, never on
  hover, never in print, and never under reduced motion.
- Direction/settings changes re-layout instantly; the viewport transform can transition, but nodes do
  not morph. A FLIP layout animation is a later effect, not a v1 promise.
- No sound, no confetti, no pulsing loop. Motion supports the walk; it is not decoration.

## Toolbar

The controller owns it; M3 only provides `printTree`. Buttons: View (Tree/List), Fit, Zoom out,
Zoom in, Rotate, Fullscreen, Display, Play, Print. Plain HTML with `role="toolbar"`,
`aria-label` from the messages, and an accessible name on every button. `toolbar: false` removes it.
The Display button is hidden when `settings: false`. The Play button is hidden in the generic core
unless the preset enables walk mode.

## Keyboard

- Roving tabindex: only the selected node (or the start) is in the tab order. Tab enters the tree
  once, not forty times.
- Arrow keys move focus to the nearest node in that direction (screen coordinates, a 60° cone,
  nearest by distance). `Home` goes to the start. `Enter`/`Space` selects and opens the detail card;
  in walk mode it advances when there is one choice.
- `Escape` closes the card, then clears the selection, then exits fullscreen.
- `R` rotates the layout; `+`/`-` zoom; `0` fits (when the SVG has focus, not while typing).
- Tab leaves the tree for the toolbar; arrow keys move between its buttons.
- Focus is never trapped. When the card closes, focus returns to the node.

## Screen readers

- Each node: `<g role="button" tabindex="-1" aria-label="Roll the dice. Decision. Two outcomes.">`.
  Include the kind, the number of outcomes, the media alt text and the note's first sentence? Keep
  the label short; the note is in the card.
- The SVG has `role="group"` and an `aria-label` from the title. Use the localized `a11y.*` strings.
- The outline is a nested `<ul>` of every node, with its text, media alt, note and labeled edges. It
  is visually hidden in tree view and becomes the List view when toggled. This is a readable fallback
  and helps search engines.
- The walk bar uses `aria-live="polite"` for step announcements. Do not announce the whole path on
  every step.
- Visible focus ring on the node shape (`:focus-visible`), at least 3:1 against the surface.
- Color is not the only signal: the active path is thicker and has an arrow, not just an accent
  color. Dimmed nodes keep readable contrast (do not drop below 4.5:1 for text).
- Images: informative alt text is part of the node label; decorative images are hidden.

## Detail card

- Desktop: a panel on the right of the tree within the container, max 280 px. It pushes the tree
  width, so re-fit if needed.
- Narrow screens: a bottom sheet, max 45% of the viewport, scrollable.
- Contents: node text, image/icon with alt, note, group label, outgoing choices, incoming count
  ("2 paths lead here"), a rule link if present, and "Trace path".
- Close button, Escape, and clicking the background close it.
- `aria-labelledby` points at the node text heading. It is not a modal dialog.

## UI states

| Class | Meaning |
| --- | --- |
| `is-start` | The start node |
| `is-hover` | Pointer or keyboard focus |
| `is-selected` | Last selected |
| `is-path` | On the traced path |
| `is-dim` | Not on the traced path |
| `is-current` | Current node in walk mode |
| `is-choice` | An outgoing edge or node that is a valid choice now |
| `is-rulebook-active` | Matched a rulebook section (M5) |

CSS uses these classes for color, stroke width and opacity. The JS never writes inline colors.

## Steps

- [ ] Write `src/interact/controller.ts` with state, `setState`, class updates and events.
- [ ] Add the detail card (HTML, labelled, focus return, image alt).
- [ ] Add path tracing (BFS from M1) and the breadcrumb.
- [ ] Add the walk bar, history, announcements and the reduced-motion branch.
- [ ] Add pan/zoom/fit, Ctrl+wheel, the fullscreen overlay and the ResizeObserver.
- [ ] Add rotate, the display settings panel, persistence and the reset action.
- [ ] Add `src/i18n` (`en`, `t`, `formatDiagnostic`) and wire every string.
- [ ] Add the motion layer: transitions, draw-in, `matchMedia`.
- [ ] Add roving tabindex, arrow navigation, Home, R and Escape.
- [ ] Add the outline and node aria-labels; reuse the outline as the List view.
- [ ] Add the toolbar: View, Fit, zoom, rotate, fullscreen, Display, Play, Print.
- [ ] Build `examples/basic.html` with a toolbar, settings and a walk demo.

## Tests (Playwright, Chromium)

- Click a node: `is-selected` is set, the path nodes have `is-path`, the rest have `is-dim`.
- Toggle List: the SVG hides, the outline shows, clicking an item selects it, and Tree returns to it.
- Walk: click Play, choose a labeled edge, the path grows, Back removes one step, Start over resets.
- Keyboard: Tab reaches the tree once; arrows move focus; Enter selects; Escape clears; R rotates.
- Ctrl+wheel changes the viewport transform; a plain wheel does not prevent page scroll.
- Rotate changes the layout direction, re-fits, and the text stays horizontal.
- Settings: change font size/rank gap/padding, the layout changes and no boxes overlap; reload
  restores the settings; Reset restores the defaults.
- Locale: switch to a long-string fixture; toolbar labels wrap/collapse and the `lang` attribute
  updates. RTL chrome does not clip.
- Reduced motion: no smooth pan and no draw-in; the tree is immediately interactive.
- Toolbar buttons have accessible names and work with Enter.
- axe-core on `examples/basic.html`: no serious or critical violations.
- The detail card returns focus to the node when closed and shows the group label.
- 320 px / 768 px / 1440 px: no horizontal page scroll, the tree fits or is pannable, and the panel
  is a sheet/panel as expected.
- No console errors during the run.

## Cut line

- No pinch zoom outside fullscreen.
- No drag-to-reorder or node dragging in read mode. That is the editor.
- No free arbitrary rotation; four directions.
- No minimap, no search-in-tree, no URL state in the core. Search can come later.
- No layout morph animation.
- No mobile app gestures beyond the ones above.
- No built-in locales beyond English in v1; the seam is the feature.

## Done when

- A first-time player can press Play and walk a full turn without reading the code.
- Every action is possible with a keyboard alone.
- The tree fits and stays usable at 320 px, and looks native in `pandaqi` light/dark.
- The settings panel changes font size, gaps and padding live with no overlaps.
- axe reports no serious or critical issues on the demo page.
- The tree does not steal page scrolling, and the 200-node demo stays responsive.
