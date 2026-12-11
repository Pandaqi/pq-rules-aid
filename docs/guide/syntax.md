# Syntax

A tree is a text file. One node per line. Indentation makes children. Three line forms
exist: a node, a labelled child, and a jump.

## Outline form

```
Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @act
      [no] Produce resources --> @act
  Take one action @act
```

- `@id` gives a node a readable ID. Without one, the ID comes from the text.
- Indentation is the parent link. Spaces and tabs are equal: a tab advances to the next
  4-column tab stop.
- `[yes]` is the edge label of that child, not part of its text.
- `--> @id` is a jump (a link edge) to another node. Plain `->` and `=>` are ordinary
  text. Use a jump for a loop, a merge, or a shared step.

A line that starts with `[label]` and no jump is a labelled child:

```
Rolled a 7?
  [yes] Move the robber
  [no] Produce resources
```

## Markdown headings

```
# turn: Your turn begins
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
```

`# id: text` sets the ID and the text. Without `id:`, the text is the whole heading.
The heading level is the depth. A label in front of the text (`[yes] ...`) labels the
incoming edge.

Optional fields go on their own lines and apply to the current node:

```markdown
## Take one action
note => Exactly one action per turn.
rule => gameplay
shape => pill
```

Set `format: headings` in the front matter, or use the `.gametree.md` extension.

## Front matter

```yaml
---
title: Taking a turn
start: turn
theme: pandaqi
direction: down
edgeStyle: curve
format: outline
indent: spaces
---
```

`title` is the accessible name. `start` marks the first step. The rest are display
defaults. `format` and `indent` belong to the file; the others are host defaults.

## Node attributes

Put attributes in `{...}` after the text:

```
Take one action @act {kind: decision; shape: pill; note: "Exactly one."; group: Turn}
```

| Key | Value |
| --- | --- |
| `kind` | `action`, `decision`, or a custom kind |
| `shape` | `auto`, `rounded`, `chamfer`, `pill`, `ellipse`, `diamond`, `none` |
| `note` | Longer text for the detail card |
| `rule` | A rulebook heading ID |
| `group` | A visual group name |
| `classes` | Space-separated classes: `warn`, `tip`, `muted` |
| `image` | Image URL, checked for a safe scheme |
| `imageWidth` / `imageHeight` | Numbers in pixels |
| `media` | `left`, `top` or `background` |
| `alt` | Alt text for the image |
| `icon` | An icon token such as `warning`, or a safe URL |
| `w` / `h` | A fixed size in pixels |

Custom kinds pass through. The preset decides the shape and the style; unknown kinds
get a neutral style.

## Edge attributes

A child line or a jump can carry edge attributes:

```
[yes] Move the robber --> @act {edgeStyle: orthogonal; edgeDash: dashed; fromPort: bottom; toPort: top}
```

| Key | Value |
| --- | --- |
| `label` | The edge label (same as the `[label]` prefix) |
| `edgeIcon` | An icon token or a safe URL |
| `edgeStyle` | `curve`, `orthogonal` or `straight` |
| `edgeDash` | `solid`, `dashed` or `dotted` |
| `arrow` | `end`, `both` or `none` |
| `width` | Stroke width |
| `fromPort` / `toPort` | `auto`, `top`, `right`, `bottom`, `left` |
| `labelPos` | `0` to `1` along the line |

Back edges and long edges keep a safe outer lane so a line cannot run through a box.
Their explicit ports still round-trip through the text.

## Media shorthand

```
Add the banner @banner {image: "./banner.svg"; imageWidth: 96; imageHeight: 32; media: top; alt: "Release banner"}
```

The editor offers the same fields with no upload. A broken image shows a placeholder
frame and a warning in the editor panel.

## Write it back

```ts
import { stringify, stringifyChecked } from "@pandaqi/pq-gametrees/parser";

const text = stringify(doc);                       // keeps doc.format
const checked = stringifyChecked(doc, { format: "headings" });
if (checked.diagnostics.length) {
  // a tree deeper than six levels falls back to outline with W_FORMAT_FALLBACK
}
```

The writer produces the canonical form. Comments in a source file are not kept.
