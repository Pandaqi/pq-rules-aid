# Write a tree

A tree file is plain text. Each line is one step. Indentation makes a step a child of the line above it.

You can write the same tree in two ways:

- **Outline**: indentation and `@id` tags.
- **Markdown headings**: `#`, `##`, `###` levels.

Pick the form that reads best for your rules. The editor can switch between them later.

## Your first tree

```text
What do you want to do? @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @action
      [no] Produce resources --> @action
  Take one action @action
```

One line can hold these parts:

```text
[indent] [label] text [@id] [{attributes}] [--> @target]
```

- `indent` makes the parent link.
- `[label]` names the choice from the parent.
- `text` is the words in the box.
- `@id` gives the step a stable name.
- `{...}` adds details.
- `--> @id` jumps to another step.

Most lines need only text. Add the other parts when you need them.

## Indentation

- Use spaces or tabs. A tab moves to the next 4-column stop.
- Mixed indentation is fine.
- The parser removes the common indent first.
- Two spaces per level is a good default. It is not a rule.
- Steps at column 0 are roots. More than one root is allowed.

```text
Start
  Child
    Grandchild
  Second child
```

A dedent must return to an earlier indent level. If it does not, the parser reports `E_INDENT`. It attaches the line to the nearest parent above it. The rest of the file still opens.

## Steps in a fixed order

Number sibling lines when one must happen before the other.

```text
Night falls
  1. The seer checks a player
  2. The werewolves pick a victim
  3. Everyone wakes up
```

- The numbered steps become one chain, and each shows its number.
- The run must start at `1.` and reach at least `2.`.
- Lines under a numbered step lead on to the next number.
- `{step: 2}` sets the number on one step without changing the links.

## Labels

A label describes the choice that leads to a step. Put it at the start of the line, in square brackets.

```text
Rolled a 7?
  [yes] Move the robber
  [no] Produce resources
```

- The label belongs to the edge, not to the node text.
- A label works on a normal step and on a jump line.
- The label comes before the ID: `[yes] Move the robber @robber`.
- If a line has both `[label]` and `{label: ...}`, the bracket label wins and you get a warning.

## IDs and jumps

An ID names a step so you can jump to it.

- Start with a letter.
- Then use letters, digits, `_` or `-`.
- Use at most 32 characters.
- Write the ID exactly as you declared it. IDs are case-sensitive.

Without `@id`, the parser makes an ID from the text:

1. Lowercase the text.
2. Keep ASCII letters and digits.
3. Join words with `-`.
4. Cut the result at 32 characters.
5. Add `-2`, `-3`, and so on when the name is already used.

A duplicate explicit ID is an error. The first node keeps the ID. The later node gets an automatic ID.

Use `-->` to jump to another step:

```text
Build
  Pay the cost --> @action
```

- Put a space before `-->`. `Trade 2 -> 1` stays normal text.
- A jump line holds a label, one or more targets, and optional attributes: `[Next player] --> @turn {stub: true}`.
- Separate several targets with commas: `--> @pass, @take`.
- A target may appear later in the file.
- An unknown target is an error. The message suggests close IDs.

Jumps make loops, merges, and shared steps. Use a child line for a normal step. Use a jump for a shortcut.

## Steps, decisions, and ends

- Text that ends in `?` makes a decision. It gets the decision style.
- Any other text makes an action.
- A step with no outgoing edge is drawn as an end.
- Set the kind by hand with `{kind: ...}`.

Built-in kinds are `action`, `decision`, and `end`. A custom kind is a lowercase token. It gets a neutral style and a class you can style.

```text
Take one action @action {kind: decision}
```

## Attributes

Put attributes in braces at the end of the line:

```text
Take one action @act {kind: decision}
Take one action @act {shape: pill}
Take one action @act {note: "Exactly one action."}
Take one action @act {rule: gameplay}
```

- Separate multiple pairs with a semicolon.
- Quote a value that contains a semicolon, `}`, a quote, or leading or trailing spaces.
- An attribute block on a node also styles the edge that enters that node.
- On a jump line, edge attributes apply to every edge on that line.
- An unknown key is kept and reports `W_UNKNOWN_ATTR`.
- Use the exact key spelling. Attribute keys are case-sensitive.

### Node keys

| Key | Value |
| --- | --- |
| `note` | Longer text for the detail card |
| `kind` | `action`, `decision`, `end`, or a custom token |
| `shape` | `rounded`, `chamfer`, `pill`, `ellipse`, `diamond`, `none` |
| `class` | Space-separated classes |
| `group` | Visual box label. Ranking does not change |
| `rule` | ID of a pq-rulebook section |

Built-in classes are `warn`, `tip`, and `muted`. The class name goes on the node directly. You can style `.pq-node.warn` or your own `.pq-node.my-class`. Read [Themes](/guide/themes) for the selectors.

### Edge keys

| Key | Value |
| --- | --- |
| `label` | Label of the incoming edge. `[label]` is shorter |
| `edgeIcon` | Icon token, or an `http(s)` or `data:image` URL |
| `edgeStyle` | `curve`, `orthogonal`, `straight` |
| `edgeDash` | `solid`, `dashed`, `dotted` |
| `arrow` | `end`, `both`, `none` |
| `width` | Stroke width from 1 to 8 |
| `fromPort` | `auto`, `top`, `right`, `bottom`, `left` |
| `toPort` | `auto`, `top`, `right`, `bottom`, `left` |
| `labelPos` | Position from 0 to 1 along the route |
| `stub` | `true` or `false`. Cut a return edge to a short tag |

### Images and icons

```text
Add the banner @banner {image: "./banner.svg"}
Add the badge @badge {media: top}
Add the caption @caption {imageAlt: "Release banner"}
Add the icon @icon {imageWidth: 96}
```

- `image` accepts `http:`, `https:`, a relative path, or a `data:image/...` URL.
- `icon` accepts a built-in token such as `warning`, or an `http(s)` or `data:image` URL. A relative icon path is not accepted.
- `media` is `left` (the default), `top`, or `background`.
- `imageWidth` and `imageHeight` are pixels. They reserve space before the image loads.
- `imageAlt` describes the image for screen readers.
- Any other URL scheme is dropped with `W_BAD_URL`.
- Separate multiple attributes with a semicolon.

Read [Images and icons](/guide/media) for the icon list and more examples.

### Position and size

The editor writes these keys when you drag or resize a node:

| Key | Meaning |
| --- | --- |
| `x`, `y` | Manual center position |
| `w`, `h` | Fixed width and height |

You can write them by hand, but the editor is easier. Use `Reset position` in the editor to remove them.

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
- `#` is a root step, not the page title.
- `id: text` sets the ID and the text.
- Without `id:`, the whole heading is the text and the ID is automatic.
- A label goes before the tag: `#### [yes] move: Move the robber`.
- A jump can sit on the heading line or on its own line.
- A heading that skips a level gets `W_HEADING_SKIP`, not an error.
- Headings can be at most six levels deep. Seven or more `#` gives `E_HEADING_DEPTH`.
- Put `format: headings` in the front matter when the file does not end in `.ruletree.md`.

### Extra fields

Put a known field on its own line after a heading:

```markdown
## Take one action
note => Exactly one action per turn.
rule => gameplay
shape => pill
```

- The key is case-insensitive.
- A later line wins.
- Only known keys become attributes. A line with `=>` that is not a known key stays prose.
- Use `{...}` for edge keys and unknown keys.

## Front matter

A file can start with a block between `---` lines:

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
| `title` | Name of the tree |
| `start` | ID of the first step |
| `theme` | `pandaqi`, `playful`, `neutral`, or a custom name |
| `direction` | `down`, `right`, `up`, `left` |
| `edgeStyle` | `curve`, `orthogonal`, `straight` |
| `locale` | Language code for the interface |
| `motion` | `auto`, `full`, `reduced`, `none` |
| `brief` | `true`, `false`, `auto` for the short view |
| `loopbacks` | `auto` or `full` for return edges |
| `format` | `outline` or `headings` |
| `indent` | `spaces` or `tabs` for the writer |

- `format` wins over the file extension.
- An unknown `format` reports `E_FORMAT` and falls back to outline.
- Other keys are kept as metadata. The gallery uses `players`, `time`, `complexity`, and `source`.

## Short view and return edges

A file can open in a shorter view:

```yaml
---
brief: true
---
```

- `brief: true` opens the short view. It holds about seven steps and follows the start chain to the first choice.
- A large tree also gets a medium view between short and full.
- A cut step shows `+N`, the number of hidden steps behind it. Click it to open that branch.
- `brief: auto` uses the short view only for a large tree.
- `brief: false` starts with the full tree.
- The full tree stays one setting away.

A return edge is a link back to an earlier step:

```text
  End your turn
    [Next player] --> @turn
```

- A ruletree cuts a long return edge to a short tag by default.
- A plain diagram draws every return edge by default.
- A return to the first step shows a short `↩` tag with the target name.
- `{stub: true}` forces a short tag. `{stub: false}` draws the full edge.
- `loopbacks: full` in the front matter draws every return edge. An explicit `stub: true` still wins.

## Quoting and comments

You can write most text without quotes. Quote the whole text when it has any of these:

- It starts with `[`, `#`, `{`, `}`, or `"`.
- It starts with `-->`.
- It contains ` -->`, ` @`, or ` {`.
- It has leading or trailing spaces.

```text
"Roll a 6 --> draw a card"
```

Inside quotes, write `\"` for a quote and `\\` for a backslash.

A line that starts with `<!--` is a comment. The comment runs until `-->` and can span lines.

```text
<!-- This note is for the author. -->
Start @start
```

Comments are not kept when the tree is written back.

## Common mistakes

| Problem | Check |
| --- | --- |
| A line became a child of the wrong step | The indent must match an earlier level |
| A jump does nothing | The target ID exists, has no typo, and `-->` has a space before it |
| `[yes]` shows up in the box | The label must be at the start of the line |
| Text splits at `-->` | Quote the whole text |
| `seven:` shows up in a heading | The part before `:` must be a valid ID |
| An attribute is ignored | The key spelling and the semicolon separators |
| An image is blank | The URL scheme must be allowed |
| A step is unreachable | It needs a child line or a jump from another step |

## Technical details

### Parse and write

```ts
import { parse, stringify, stringifyChecked } from "@pandaqi/pq-rules-aid/parser"

const { doc, diagnostics } = parse(text)
const canonical = stringify(doc)
const checked = stringifyChecked(doc, { format: "headings" })
```

- `parse` never throws on user text. Every problem becomes a diagnostic with a `code`, `line`, `column`, and optional `params`.
- `stringify` writes the canonical form. Comments and the original indentation are not kept.
- `stringifyChecked` reports `W_FORMAT_FALLBACK` when a headings document is too deep to write as headings. The text then falls back to the outline form.

### Main diagnostic codes

| Code | Meaning |
| --- | --- |
| `E_INDENT` | A dedent matches no earlier level |
| `E_DUP_ID` | Two nodes use the same explicit ID |
| `E_UNKNOWN_REF` | A jump target does not exist |
| `E_EMPTY_TEXT` | A node line has no text |
| `E_ATTR` | A malformed attribute block or quote |
| `E_START` | `start` names a missing node |
| `E_FORMAT` | Unknown `format` value |
| `W_HEADING_SKIP` | A heading skips a level |
| `W_NO_OUTCOMES` | A decision has no outgoing edge |
| `W_UNREACHABLE` | A node cannot be reached from the start |
| `W_DUP_EDGE` | The same edge appears twice |
| `W_UNKNOWN_ATTR` | Unknown attribute key, kept anyway |
| `W_BAD_URL` | A URL with a blocked scheme, dropped |

The full list is in the [API reference](/reference/api).
