# Themes

A theme is a set of CSS custom properties on the host.
There is no theme object and no JavaScript palette.

Two themes are built in:

- `pandaqi`
  - Uses warm cream, plum, amber and mint. It follows the Pandaqi site tokens when they exist.
  - Has 16 px corners, Dosis headings and Raleway body text.
- `neutral`
  - Uses warm paper and a soft blue. It has 16 px corners and Nunito text.
  - Follows the operating system dark mode.

Both themes are friendly by default.
Nodes are rounded, shadows are soft and the palette has low contrast edges.

```ts
new GameTree(host, { text, theme: "pandaqi" })
```

Any other name passes through.
Your own CSS can then define the tokens.

```html
<div class="pq-tree" data-theme="blueprint">…</div>
```

## Colour tokens

| Token | Use |
| --- | --- |
| `--pq-tree-surface`, `--pq-tree-surface-2` | Page and panel backgrounds |
| `--pq-tree-ink`, `--pq-tree-muted`, `--pq-tree-inverse` | Text |
| `--pq-tree-accent`, `--pq-tree-accent-strong`, `--pq-tree-on-accent` | Accent and its label |
| `--pq-tree-focus` | Focus ring |
| `--pq-tree-success`, `--pq-tree-warning`, `--pq-tree-danger` | States |
| `--pq-tree-node-bg`, `--pq-tree-node-border`, `--pq-tree-node-border-strong` | Node boxes |
| `--pq-tree-node-shadow`, `--pq-tree-media-bg` | Depth and media |
| `--pq-tree-decision-bg`, `--pq-tree-decision-border`, `--pq-tree-end-bg`, `--pq-tree-end-border` | Kind styles |
| `--pq-tree-edge`, `--pq-tree-edge-muted` | Lines |
| `--pq-tree-label-bg`, `--pq-tree-label-border` | Edge labels |
| `--pq-tree-group-bg`, `--pq-tree-group-border` | Group boxes |
| `--pq-tree-toolbar-bg`, `--pq-tree-button-bg`, `--pq-tree-button-hover` | Toolbar |
| `--pq-tree-panel-bg`, `--pq-tree-panel-border`, `--pq-tree-panel-ink` | Panels |
| `--pq-tree-font`, `--pq-tree-font-heading`, `--pq-tree-font-size` | Type |
| `--pq-tree-radius`, `--pq-tree-radius-sm` | Corners |

Override them on the host or on any ancestor:

```css
.pq-tree[data-theme="blueprint"] {
  --pq-tree-surface: #0d1b2a;
  --pq-tree-ink: #e3f0fb;
  --pq-tree-accent: #4ea3ff;
  --pq-tree-node-bg: #16324a;
  --pq-tree-node-border: #3f6f9f;
  --pq-tree-edge: #79a8d4;
  --pq-tree-toolbar-bg: #12283c;
}
```

The theme changes the graph and the chrome.
Both read the same tokens.

## Light and dark

The package ships light tokens.
For dark mode, set the same tokens under your own selector.

```css
[data-display-mode="dark"] .pq-tree {
  --pq-tree-surface: #14131a;
  --pq-tree-ink: #f2eef8;
  --pq-tree-node-bg: #211f2b;
  --pq-tree-node-border: #4a4560;
  --pq-tree-edge: #8d86a8;
}
```

The gallery uses this pattern.
Its dark palette is part of the site, not of the package.

## Fonts

`--pq-tree-font` and `--pq-tree-font-heading` name font stacks.

- The package does not download fonts.
- The `pandaqi` theme asks for Dosis and Raleway.
- The `neutral` theme asks for Nunito.
- Load the font in the page for the intended look.

The gallery loads Dosis, Nunito and Raleway from Google Fonts.
A host can use local files or the system fallbacks.

Load a custom font before the first measure.
A late font changes every width, so the tree measures again on `document.fonts.ready`.

## Print

The print stylesheet copies the tokens into the printed page and expands the tree.
A dark theme should set a light print palette in `@media print` if you print it often.
The gallery's print button uses light tokens on purpose.
