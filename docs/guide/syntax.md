# Write a tree

A tree is a text file.
One step per line.
Indentation makes children.

You can write it in two ways.
Both make the same graph.

- **Outline**: indentation and `@id`.
- **Markdown headings**: `#`, `##`, `###`.

Pick the one that reads best for your rules.
You can switch later in the editor.

## The smallest tree

```text
What do you want to do? @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @action
      [no] Produce resources --> @action
  Take one action @action
```

Each line has this shape:

```
[indent] [label] text [@id] [{attributes}] [--> @target]
```

- `indent` makes the parent link.
- `[label]` labels the edge from the parent.
- `text` is the node text.
- `@id` gives the node a stable name.
- `{...}` adds attributes.
- `--> @id` adds a link edge to another node.

## Indentation

Spaces and tabs are equal.
A tab moves to the next 4-column stop.
Mixed indentation is fine.

The common indent is removed first.
Two spaces is the usual style, not a rule.

A dedent must land on an existing level.
If it does not, the parser reports `E_INDENT` and keeps the rest of the file.

Root steps sit at column 0.
More than one root is allowed.

## Labels

A label describes the choice:

```text
Rolled a 7?
  [yes] Move the robber
  [no] Produce resources
```

`[yes]` belongs to the edge.
It is not part of the node text.

Labels also work on a jump:

```text
  [Next player] --> @turn
```

## Jumps

Use `-->` to link to another node:

```text
Build
  Pay the cost --> @action
```

A jump line starts with an optional label and `-->`:

```text
[Next player] --> @turn
```

Use a jump for a loop, a merge or a shared step.

Plain `->` and `=>` are normal text.
`Trade 2 -> 1` needs no quotes.
Only `-->` starts a jump.

## Decisions and ends

A trailing `?` makes a node a decision:

```text
Rolled a 7?
```

A node with no children is an end.
That is derived, not written.

## Short view

A file can open in a shorter view:

```yaml
---
brief: true
---
```

`brief: true` keeps the start and the first child level.
Every cut branch shows a tag with the number of hidden steps.
The full tree stays available in the display settings.

`brief: auto` uses the short view only for a large tree.
`brief: false` starts with the full tree.

The gallery uses the short view by default.

## Loops and stubs

A return edge is a link that goes back to an earlier step:

```text
  End your turn
    [Next player] --> @turn
```

A long return edge crosses the whole tree.
The default view cuts it to a short stub with a tag:

```text
[Next player] --> @turn
```

The tag names the target.
A return to the start shows `↩ Start`.
No long arrow covers the tree.

You can force or block one stub:

```text
[Back to the start] --> @turn {stub: true}
[Show the whole loop] --> @turn {stub: false}
```

`loopbacks: full` in the front matter turns auto stubs off.
An explicit `stub: true` still wins.

You can override the kind:

```text
Take one action @action {kind: decision}
```

Built-in kinds are `action` and `decision`.
Any other lowercase token is a custom kind.
It gets a neutral shape and a `data-kind` attribute for CSS.

## Markdown headings

```markdown
# turn: What do you want to do?
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @action
#### [no] Produce resources --> @action
## action: Take one action
```

- The number of `#` is the depth.
- `#` is a root, not the page title.
- `id: text` sets the ID and the text.
- Without `id:`, the whole heading is the text and the ID is generated.
- A label goes before the tag: `#### [yes] move: Move the robber`.
- A heading can hold a jump on the same line.
- A separate `[label] --> @id` line also works.

The title comes from the front matter.
A heading skips a level with a warning, not an error.
A tree deeper than six levels cannot use headings.
The writer then falls back to the outline form and reports `W_FORMAT_FALLBACK`.

### Optional fields

Put a field on its own line after a heading:

```markdown
## Take one action
note => Exactly one action per turn.
rule => gameplay
shape => pill
```

The key is case-insensitive.
A later line wins.
An unknown key stays as prose, so `=>` in a sentence is safe.
Use `{...}` for an unknown key or for edge attributes.

## Front matter

A file can start with `---` and end the block with `---`.

```yaml
---
title: Taking a turn
start: turn
theme: pandaqi
direction: down
format: outline
indent: spaces
---
```

| Key | Meaning |
| --- | --- |
| `title` | Title for the detail card and the accessible name |
| `start` | ID of the first step |
| `theme` | `pandaqi`, `neutral` or a custom name |
| `direction` | `down`, `right`, `up` or `left` |
| `edgeStyle` | `curve`, `orthogonal` or `straight` |
| `locale` | Language code for the interface |
| `motion` | `auto`, `full`, `reduced` or `none` |
| `brief` | `true`, `false` or `auto` for the short view |
| `loopbacks` | `auto` or `full` for return edges |
| `format` | `outline` or `headings` |
| `indent` | `spaces` or `tabs` for the writer |

Other keys are kept as metadata.
The gallery uses `players`, `time`, `complexity` and `source`.

If `format` is present, it wins over the extension.
An unknown format reports `E_FORMAT` and falls back to outline.

## IDs

An ID must start with a letter.
Then letters, digits, `_` or `-`.
At most 32 characters.

Without `@id`, the ID comes from the text:

- Lowercase the text.
- Keep ASCII letters and digits.
- Join words with `-`.
- Cut at 32 characters.
- Add `-2` on a collision.

Duplicate IDs are an error.
The first node keeps the ID.
The later node keeps its text under a new automatic ID.

A target may appear before its definition.
An unknown target is an error.
The message shows the line and up to three close IDs.

## Attributes

Put attributes in `{...}`:

```text
Take one action @act {kind: decision; shape: pill; note: "Exactly one."; rule: gameplay}
```

A node attribute block also describes the edge that enters the node.
On a jump line, edge keys apply to every edge on that line.

### Node keys

| Key | Value |
| --- | --- |
| `note` | Longer text for the detail card and hover card |
| `rule` | ID of a pq-rulebook section |
| `class` | Space-separated classes. The renderer adds `is-<token>` |
| `kind` | `action`, `decision` or a custom token |
| `shape` | `rounded`, `chamfer`, `pill`, `ellipse`, `diamond`, `none` |
| `image` | Image URL |
| `imageAlt` | Alt text for the image |
| `icon` | Icon token or a safe image URL |
| `media` | `left`, `top` or `background` |
| `imageWidth` | Width in pixels |
| `imageHeight` | Height in pixels |
| `x`, `y` | Manual position from the editor |
| `w`, `h` | Manual size from the editor |
| `group` | Visual box label. Ranking does not change |

Built-in classes are `warn`, `tip` and `muted`.
Built-in shapes follow the kind by default.

### Edge keys

| Key | Value |
| --- | --- |
| `label` | Label of the incoming edge. `[label]` is the shorter form |
| `edgeIcon` | Icon token or a safe image URL |
| `edgeStyle` | `curve`, `orthogonal` or `straight` |
| `edgeDash` | `solid`, `dashed` or `dotted` |
| `arrow` | `end`, `both` or `none` |
| `width` | Stroke width from 1 to 8 |
| `fromPort` | `auto`, `top`, `right`, `bottom` or `left` |
| `toPort` | `auto`, `top`, `right`, `bottom` or `left` |
| `labelPos` | Position from 0 to 1 along the route |
| `stub` | `true` or `false`. Cut a return edge to a short tagged stub |

An unknown key is kept and reports `W_UNKNOWN_ATTR`.

### URLs

Images and icons accept `http:`, `https:`, relative paths and `data:image/*`.
Anything else is dropped with `W_BAD_URL`.
The renderer never passes a `javascript:` URL to an image.

## Media

```text
Add the banner @banner {image: "./banner.svg"; imageWidth: 96; imageHeight: 32; media: top; imageAlt: "Release banner"}
```

Declare the size when you can.
The layout reserves the box, so the text does not jump after the image loads.

## Quotes

Put the text in quotes when it contains ` -->`, ` @` or ` {`.
Also quote text that starts with `[`, `#` or `-->`.
Also quote leading or trailing spaces.

```text
"Roll a 6 --> draw a card"
```

Quoted text may contain `\"` and `\\`.
Text may contain `#`, `@`, `:` and `?` in the middle without quotes.

## Write it back

```ts
import { stringify, stringifyChecked } from "@pandaqi/pq-gametrees/parser"

const text = stringify(doc)
const checked = stringifyChecked(doc, { format: "headings" })

if (checked.diagnostics.length) {
  // A tree deeper than six levels falls back to outline.
}
```

The writer produces the canonical form.
Comments in the source are not kept.

## Errors you may see

| Code | Meaning |
| --- | --- |
| `E_INDENT` | A dedent matches no earlier level |
| `E_DUP_ID` | Two nodes use the same explicit ID |
| `E_UNKNOWN_REF` | A jump target does not exist |
| `E_EMPTY_TEXT` | A node line has no text |
| `E_ATTR` | A malformed attribute block |
| `E_START` | `start` names a missing node |
| `E_FORMAT` | Unknown `format` value |
| `W_HEADING_SKIP` | A heading jumps more than one level down |
| `W_UNKNOWN_ATTR` | Unknown attribute key, kept anyway |
| `W_BAD_URL` | A URL with a blocked scheme, dropped |
