# Themes

A theme is a set of CSS custom properties on the host. There is no theme object and no
JavaScript palette. The built-in names are `pandaqi` and `neutral`; any other name passes
through and lets your own CSS define the tokens.

```ts
new GameTree(host, { text, theme: "pandaqi" });
```

```html
<div data-theme="blueprint" class="pq-tree">…</div>
```

## The token contract

| Token | Use |
| --- | --- |
| `--pq-tree-surface`, `--pq-tree-surface-2` | page and panel backgrounds |
| `--pq-tree-ink`, `--pq-tree-muted`, `--pq-tree-inverse` | text |
| `--pq-tree-accent`, `--pq-tree-accent-strong`, `--pq-tree-on-accent` | accent and its label |
| `--pq-tree-focus` | focus ring |
| `--pq-tree-success`, `--pq-tree-warning`, `--pq-tree-danger` | states |
| `--pq-tree-node-bg`, `--pq-tree-node-border`, `--pq-tree-node-border-strong` | node boxes |
| `--pq-tree-node-shadow`, `--pq-tree-media-bg` | depth and images |
| `--pq-tree-decision-bg`, `--pq-tree-decision-border`, `--pq-tree-end-bg` | kind styles |
| `--pq-tree-edge`, `--pq-tree-edge-muted` | lines |
| `--pq-tree-label-bg`, `--pq-tree-label-border` | edge labels |
| `--pq-tree-group-bg`, `--pq-tree-group-border` | group boxes |
| `--pq-tree-toolbar-bg`, `--pq-tree-button-bg`, `--pq-tree-button-hover` | chrome |
| `--pq-tree-panel-bg`, `--pq-tree-panel-border`, `--pq-tree-panel-ink` | panels |
| `--pq-tree-font`, `--pq-tree-font-heading`, `--pq-tree-font-size` | type |
| `--pq-tree-radius`, `--pq-tree-radius-sm` | corners |

Override them on the host or any ancestor:

```css
.pq-tree[data-theme="blueprint"] {
  --pq-tree-surface: #0d1b2a;
  --pq-tree-ink: #e3f0fb;
  --pq-tree-accent: #4ea3ff;
  --pq-tree-node-bg: #16324a;
  --pq-tree-node-border: #3f6f9f;
  --pq-tree-edge: #79a8d4;
}
```

The M8 process flow uses exactly this block. The theme affects the graph and the chrome,
because both read the same tokens.

## Dark mode

The package ships light tokens. For dark mode, set the same tokens under your own
selector. The gallery puts `data-display-mode="dark"` on the page and rewrites the tree
tokens with its site CSS; that rule is part of the gallery, not the package.

```css
[data-display-mode="dark"] .pq-tree {
  --pq-tree-surface: #14131a;
  --pq-tree-ink: #f2eef8;
  --pq-tree-node-bg: #211f2b;
  --pq-tree-node-border: #4a4560;
  --pq-tree-edge: #8d86a8;
}
```

## Fonts and fallbacks

`--pq-tree-font` and `--pq-tree-font-heading` name font stacks. A custom font must be
loaded before the first measure, or call `tree.setDoc(tree.doc)` after the font loads to
re-measure. The renderer rewrites wrapped text on `document.fonts.ready` when available.

## Print

The print stylesheet copies the tokens into the printed page and expands the tree to one
sheet. A theme with a dark surface should set a light print palette in `@media print` if
you print it often; the gallery's print button uses the light tokens on purpose.
