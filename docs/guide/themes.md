# Themes

A theme is a set of CSS custom properties on the tree host. A `.theme` file fills the same properties.

```ts
new RulesAid(host, { src: "/trees/turn.ruletree", theme: "pandaqi" })
```

## Default

A tree without a theme wears the neutral theme. It keeps the `pandaqi` look on a page with `--pq-primary` or `--pq-page` tokens, and inside a rulebook. A tree inside a themed page takes that theme.

## Shared `.theme` files

One `.theme` file dresses a quiz, a room, a rulebook and a tree.

```ts
new RulesAid(host, { src: "/trees/turn.ruletree", theme: "forest" })
```

- A name such as `forest` loads `themes/forest/forest.theme` next to the tree file.
- A path that ends in `.theme` loads that file.
- A tree file can ask for it with `theme: forest` in its front matter.
- A name that your CSS already styles stays a CSS theme.
- `themeReady()` resolves when the theme is on.
- Dark mode, high contrast and print follow from the theme.

## Built-in themes

| Name | Look | Dark mode |
| --- | --- | --- |
| `pandaqi` | Warm cream, plum and amber. Uses the Pandaqi site tokens when they exist | Follows the site tokens |
| `playful` | Bright yellow, pink and purple, with bolder type and rounder corners | Follows the OS and `data-display-mode` |
| `neutral` | The neutral theme that all our tools share | Follows the OS, `data-display-mode` and the rulebook classes |

Switch at runtime:

```ts
tree.setTheme("playful")
```

Any other name passes through. The host gets `data-theme="blueprint"`, for example. It then waits for your CSS block. Without a block it keeps the base system colours.

## Write a custom theme

1. Pick a name.
2. Set `theme` to that name.
3. Add CSS rules for `.pq-tree[data-theme="<name>"]`.
4. Override only the tokens you care about. The rest keep their base values.

```ts
const tree = new RulesAid(host, { src: "/trees/turn.ruletree", theme: "blueprint" })
```

Here is one declaration per rule. Repeat the selector for each token you want to change.

```css
.pq-tree[data-theme="blueprint"] {
  --pq-tree-surface: #0d1b2a
}

.pq-tree[data-theme="blueprint"] {
  --pq-tree-node-bg: #16324a
}

.pq-tree[data-theme="blueprint"] {
  --pq-tree-accent: #4ea3ff
}
```

The blueprint example uses these values:

| Token | Value |
| --- | --- |
| `--pq-tree-surface` | `#0d1b2a` |
| `--pq-tree-surface-2` | `#132a3f` |
| `--pq-tree-ink` | `#e3f0fb` |
| `--pq-tree-muted` | `#a8c4dc` |
| `--pq-tree-accent` | `#4ea3ff` |
| `--pq-tree-accent-strong` | `#7cbcf7` |
| `--pq-tree-on-accent` | `#07121e` |
| `--pq-tree-focus` | `#8cc7ff` |
| `--pq-tree-node-bg` | `#16324a` |
| `--pq-tree-node-border` | `#3f6f9f` |
| `--pq-tree-node-border-strong` | `#6fa3d0` |
| `--pq-tree-decision-bg` | `#1d3f5e` |
| `--pq-tree-decision-border` | `#4ea3ff` |
| `--pq-tree-end-bg` | `#123a52` |
| `--pq-tree-end-border` | `#6fa3d0` |
| `--pq-tree-edge` | `#79a8d4` |
| `--pq-tree-edge-muted` | `#3f6f9f` |
| `--pq-tree-label-bg` | `#0f2438` |
| `--pq-tree-label-border` | `#3f6f9f` |
| `--pq-tree-group-bg` | `#10263a` |
| `--pq-tree-group-border` | `#2f5d8a` |
| `--pq-tree-toolbar-bg` | `#0b1f31` |
| `--pq-tree-toolbar-ink` | `#e3f0fb` |
| `--pq-tree-button-bg` | `#16324a` |
| `--pq-tree-button-hover` | `#1d3f5e` |
| `--pq-tree-panel-bg` | `#0f2438` |
| `--pq-tree-panel-border` | `#2f5d8a` |
| `--pq-tree-panel-ink` | `#e3f0fb` |

- Set tokens on the host or on any ancestor. They inherit like normal CSS.
- The graph and the chrome read the same tokens.
- Text contrast is your responsibility. Check node text on the node fill.
- Check menu text on the panel fill.

## Dark mode

`playful` and `neutral` already have dark values.

- `neutral` and `.theme` files follow the operating system, `data-display-mode` and the rulebook dark and contrast classes.
- `playful` follows the OS and the `data-display-mode="dark"` attribute on `<html>`.
- `pandaqi` follows the `--pq-page`, `--pq-surface` and `--pq-text` tokens of the page.

For a custom theme, add dark rules with the trigger you already use. Use one declaration per rule.

```css
:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-surface: #08111c
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-ink: #e9f4ff
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-node-bg: #10263a
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-node-border: #4b7aa8
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-edge: #8fbde6
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-toolbar-bg: #0b1f31
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-panel-bg: #0b1f31
}

:root[data-display-mode="dark"] .pq-tree[data-theme="blueprint"] {
  --pq-tree-panel-ink: #e9f4ff
}
```

If the page has no switch, use `@media (prefers-color-scheme: dark)` instead.

Do not mix both triggers unless you want the explicit mode to win over the OS. The built-in `playful` theme does this with `:root:not([data-display-mode="light"])`.

## Tokens

### Colour

| Token | Use |
| --- | --- |
| `--pq-tree-surface`, `--pq-tree-surface-2`, `--pq-tree-overlay` | Page, raised areas, overlay |
| `--pq-tree-ink`, `--pq-tree-muted`, `--pq-tree-inverse` | Text, secondary text, inverse colour |
| `--pq-tree-accent`, `--pq-tree-accent-strong`, `--pq-tree-accent-soft`, `--pq-tree-on-accent` | Accent, hover accent, soft accent, label on accent |
| `--pq-tree-success`, `--pq-tree-warning`, `--pq-tree-danger`, `--pq-tree-focus` | State colours and focus ring |

### Graph

| Token | Use |
| --- | --- |
| `--pq-tree-node-bg`, `--pq-tree-node-border`, `--pq-tree-node-border-strong`, `--pq-tree-node-shadow` | Node fill, border, strong border, shadow |
| `--pq-tree-decision-bg`, `--pq-tree-decision-border` | Decision node |
| `--pq-tree-end-bg`, `--pq-tree-end-border` | End node |
| `--pq-tree-media-bg` | Frame behind an image or icon |
| `--pq-tree-edge`, `--pq-tree-edge-muted`, `--pq-tree-edge-width` | Lines and their width |
| `--pq-tree-label-bg`, `--pq-tree-label-border` | Edge label pill |
| `--pq-tree-group-bg`, `--pq-tree-group-border`, `--pq-tree-group-ink` | Group box and its label |

### Chrome

| Token | Use |
| --- | --- |
| `--pq-tree-toolbar-bg`, `--pq-tree-toolbar-ink` | Toolbar |
| `--pq-tree-button-bg`, `--pq-tree-button-hover` | Buttons and selects |
| `--pq-tree-panel-bg`, `--pq-tree-panel-border`, `--pq-tree-panel-ink` | Settings, detail and editor panels |

### Type and spacing

| Token | Use |
| --- | --- |
| `--pq-tree-font`, `--pq-tree-font-heading` | Body and heading font stacks |
| `--pq-tree-font-size`, `--pq-tree-font-weight`, `--pq-tree-line-height` | Text metrics |
| `--pq-tree-min-node-width`, `--pq-tree-max-node-width` | Node width range |
| `--pq-tree-node-pad-x`, `--pq-tree-node-pad-y`, `--pq-tree-media-gap` | Space inside a node |
| `--pq-tree-rank-gap`, `--pq-tree-sibling-gap`, `--pq-tree-component-gap` | Space between levels, siblings and separate parts |
| `--pq-tree-padding`, `--pq-tree-group-padding` | Space around the drawing and inside a group |
| `--pq-tree-edge-gap`, `--pq-tree-label-gap` | Space for lines and labels |
| `--pq-tree-radius`, `--pq-tree-radius-sm` | Corners |
| `--pq-tree-duration`, `--pq-tree-ease` | Transition time and curve |

The host height is `--pq-tree-height`. Set it in CSS or with the `height` option.

## Fonts

The package does not download fonts.

- `pandaqi` asks for Raleway body text and Dosis headings.
- `playful` asks for Nunito body text and Dosis headings.
- `neutral` brings its own copy of Figtree. A `.theme` file brings its own fonts.

The stacks end in system fonts. A page without these fonts still works. Load a custom font before the first measure when you can. The tree measures again when `document.fonts.ready` resolves. A late font then does not leave old widths in place.

## Print

The package print styles set a black-on-white palette. A `.theme` file prints with its own fonts and dark colours on white paper. They remove shadows and hide background images. Built-in themes print light.

A custom theme block that loads after the package CSS can override the print palette. If you print a dark theme, add one print rule per token:

```css
@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-surface: #fff
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-ink: #000
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-node-bg: #fff
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-node-border: #000
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-edge: #000
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-panel-bg: #fff
  }
}

@media print {
  .pq-tree[data-theme="blueprint"] {
    --pq-tree-panel-ink: #000
  }
}
```
