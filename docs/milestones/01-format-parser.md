# M1 — Format, model and parser

> **Status:** done. Both formats parse, round-trip and produce the same graph in the tests.

**Goal:** a `.gametree` file that reads like rules — or like Markdown — goes in; a clean graph document comes out; and the same text comes back out without surprises.

**Time:** one day. **Depends on:** [M0](00-foundations.md). **Unlocks:** [M2](02-layout.md), [M6](06-editor.md).

Part of the [roadmap](../../ROADMAP.md).

## Two formats, one graph

Both examples below describe the **same** turn. The first is the indented outline; the second is the
Markdown-heading form. A file picks its format with `format:` in the front matter, or by using the
`.gametree.md` extension. The default is `outline`.

### Outline

```gametree
---
title: Taking a Turn
start: turn
theme: pandaqi
direction: down
---

Your turn begins @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @act
      [no] Produce resources --> @act
  Take one action @act {note: "Exactly one action per turn."; rule: gameplay}
    Build
      Pay the cost --> @act
    Trade
    Play a development card
  End your turn
    [Next player] --> @turn
```

### Headings

```gametree.md
---
title: Taking a Turn
format: headings
start: turn
theme: pandaqi
direction: down
---

# turn: Your turn begins
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
#### [no] Produce resources --> @act
## act: Take one action
note => Exactly one action per turn.
rule => gameplay
### Build
#### Pay the cost --> @act
### Trade
### Play a development card
## End your turn
[Next player] --> @turn
```

This is a real game loop: a decision with two labeled outcomes, a merge at `@act`, a cycle
`act → build → pay → act`, and a back edge from the end to the start. If either format cannot express
this, stop and fix the format before M2.

## Front matter

- The file may start with `---` on its own line. It ends at the next `---`.
- One `key: value` per line. Split at the first colon. Trim both sides. Strip one pair of matching
  quotes from the value. `#` at the start of a line is a comment.
- Flat only. No lists, no nesting. Commas inside a value are plain text.
- Known keys: `title`, `format` (`outline` or `headings`), `indent` (`spaces` or `tabs`), `start`,
  `theme`, `direction` (`down`, `right`, `up`, `left`), `locale`, `motion` (`auto`, `full`,
  `reduced`, `none`). `format` and `indent` are consumed into `doc.format`/`doc.indent`; they are
  not kept in `meta`.
- All other keys are free metadata. The gallery uses `players`, `time`, `complexity`, `source`.
  The core keeps them and ignores them.
- No front matter is valid. Then `format` is `outline` (unless the `.gametree.md` extension says
  `headings`), `start` defaults to the first root node, `theme` to `pandaqi`, and `direction` to
  `down`.
- `indent` defaults to the style of the first indented content line: tabs if it starts with a tab,
  spaces otherwise. A mixed file uses the first style for output; `indent: tabs` forces tabs.
  Heading mode ignores indentation but keeps the setting for a later outline write.
- If `format` is present it wins over the extension. An unknown format is `E_FORMAT` and the parser
  falls back to outline, so the file still opens.

## Outline format

```
[indent] [label] text [@id] [{attrs}] [--> @target, @target]
```

A line that starts with `-->` is a **jump line**:

```
[indent] [label] --> @target, @target [{attrs}]
```

| Part | Rule |
| --- | --- |
| `indent` | Tabs and spaces are equal. Tabs advance to the next 4-column tab stop. The common indent is stripped first. Two spaces is the convention, not a requirement. |
| `label` | Optional `[text]` at the start. It labels the edge from the parent. On a jump line it labels the jump. |
| `text` | Everything up to ` @`, ` {`, or ` -->`. Trimmed. Must not be empty. |
| `@id` | Explicit ID: a letter, then letters, digits, `_` or `-`, at most 32 chars. |
| `{attrs}` | Optional. `key: value` pairs separated by `;`. See below. |
| `--> targets` | Optional link edges from this node or from the jump's parent. Comma-separated IDs. |

`->` and `=>` are **not** special. `Trade 2 -> 1 for a city` and `Trade 2 => 1 for a city` are valid unquoted text. Only `-->` starts a jump.
Text that contains ` -->`, ` @` or ` {` (with the leading space) must be quoted:

```
"Roll a 6 --> draw a card"
```

Quoted text may contain `\"` and `\\`. Text may contain `#`, `@`, `:`, `=>` and `?` in the middle without
quotes. A line whose text starts with `-->` must be quoted, otherwise it is a jump.

A trailing `?` makes the node a **decision**. Override it with `{kind: action}` or
`{kind: decision}`. Any other `kind` token is a custom kind: it is kept as written, gets a neutral
shape, and can be styled through `data-kind` on the host page. A node with no outgoing edges is an
**end**; that is derived, not written.

## Heading format

```markdown
## act: Take one action
note => Exactly one action per turn.
rule => gameplay
```

- ATX headings only: one to six `#`, then a space. Setext headings (`===`, `---`) are not supported.
- Heading level defines the hierarchy: a deeper heading is a child, the same level is a sibling, a
  shallower level pops back. Levels may skip (a `###` after a `#` is still a child); the parser
  emits `W_HEADING_SKIP` so the author can see the jump.
- `#` is a **root**, not the document title. The title comes from the front matter. Multiple `#`
  headings make multiple roots.
- After the heading marker, an optional `[label]` comes first. It labels the edge from the parent.
  Then comes the optional `tag:`. The tag sets the node ID; a heading without a tag gets an auto ID.
  - The **first** `word:` after the optional label is the tag. To write a sentence that starts with
    a colon phrase, give it an explicit tag: `## note: Note: this is the exception`. The node is
    `note`, the text is `Note: this is the exception`.
  - The tag must match the same ID pattern as `@id`. An invalid tag is treated as text and the node
    gets an auto ID, with `W_BAD_TAG`.
  - `#### [yes] move: Move the robber` is label `yes`, ID `move`, text `Move the robber`.
- The rest of the heading is the node text. An optional inline jump follows it:
  `#### [no] Produce resources --> @act`. The targets are link edges from this node. The trailing
  `{attrs}` block still belongs to the node and its incoming edge; use a separate `-->` line when
  the jump edge itself needs attributes. An inline jump can list several targets. A heading text
  that contains ` -->` must quote it; the first ` -->` after the text starts the inline jump. A
  heading text that starts with `[` must also quote it; otherwise the bracket is read as the edge
  label.
- A `-->` line under a heading is a jump from that heading. `[label] --> @target` is allowed. Use
  this form when the jump needs its own edge attributes or a label on the link edge.
- Blank lines, HTML comments and any other non-heading, non-jump lines are ignored. This lets the
  file read like Markdown without turning prose into nodes. Notes use a `note => ...` line or
  `{note: ...}`, not paragraphs.
- Optional fields can sit on their own lines after the heading; see [Optional fields](#optional-fields).
- Heading depth is limited to 6. A graph deeper than 6 cannot be written in this format; the writer
  falls back to outline and reports `W_FORMAT_FALLBACK`. Outline mode has no depth limit.

### Optional fields

```markdown
## act: Take one action
note => Exactly one action per turn.
rule => gameplay
```

Split at the first `=>`. The key is case-insensitive and must be a known attribute key. A known key
sets the same node or incoming-edge field as the attribute table below. Lines apply in order; a later
line wins over an inline block. An unknown key is not an attribute line: the line stays prose, so
ordinary text with `=>` is safe. Use `{...}` for an unknown key; it warns with `W_UNKNOWN_ATTR`.
Use `{...}` for a link edge, because a line belongs to the heading and its incoming edge.

Edge labels use the same `[yes]` prefix in both formats. In a heading, the prefix comes before the
tag/text: `#### [yes] move: Move the robber`. `{label: "yes"}` remains accepted as an attribute,
but the writer prefers `[yes]`. The model is identical.

## Indentation

Use an indentation stack, like Python, but measured in **columns**:

1. Expand every tab to the next multiple of `tabWidth` (default 4). A tab at column 0 becomes four
   columns; a tab after one space becomes three.
2. Strip the common indent of all content lines by columns.
3. A line with more indent than the previous node is its child.
4. A line with the same indent is a sibling.
5. A dedent must land on an existing level. If it does not, report `E_INDENT` and attach the line to
   the closest valid ancestor, so the rest of the file still parses.
6. A jump line follows the same parent rule, but it never becomes a parent.

Mixed tabs and spaces that land on the same column are the same level. There is no tab error.
Canonical output preserves the document's indent style: tabs when `doc.indent` is `tabs`, two
spaces otherwise. Tabs are first-class input, not silently converted away.

Root nodes sit at column 0. More than one root is allowed; other roots start separate components.

## IDs and references

- Auto ID: lowercase the text, keep ASCII letters and digits, join words with `-`, cut at 32 chars.
  If nothing remains, use `node`. Add `-2`, `-3` on a collision.
- `@id` wins over the auto ID. Duplicate IDs are an error. Keep the first node; the later line
  keeps its text under an auto ID, so nothing is lost.
- Collect all explicit IDs before generating any auto ID. A later `@id` must never collide with an
  earlier auto ID.
- Targets may appear before their definition. Resolve every target after the whole file is read.
- An unknown target is an error. Show the line and up to three close IDs (case-insensitive prefix or
  substring match; no need for edit distance).
- A node may have many incoming link edges but at most one child edge. The child edge is its outline
  parent (or its nearest heading ancestor). Every other incoming edge is a link.
- An edge from a node to itself is allowed and renders as a loop.

## Attributes

These keys are recognized. An attribute block at the end of a node line describes the node **and
the edge that enters it**; on a jump line, edge keys describe every edge on that line. Unknown keys
are kept and produce `W_UNKNOWN_ATTR`, so older files stay readable when the format grows.

| Key | Applies to | Meaning |
| --- | --- | --- |
| `note` | node | Longer text for the detail panel and hover card. |
| `rule` | node | ID of a pq-rulebook section. See [M5](05-integration.md). |
| `class` | node | Space-separated tokens. The renderer adds `is-<token>`. Built-ins: `warn`, `tip`, `muted`. |
| `kind` | node | `action` and `decision` are presets. Any other lowercase token is a custom kind. |
| `shape` | node | `rounded`, `chamfer`, `pill`, `ellipse`, `diamond`, `none`. Defaults from `kind`. |
| `image` | node | Image URL. `http:`, `https:`, relative and `data:image/*` only. |
| `imageAlt` | node | Alt text for the image. Empty means decorative. |
| `icon` | node | Built-in icon token (`start`, `end`, `person`, `question`, `warning`, `info`, `check`, `cross`, `arrow`) or an image URL. |
| `edgeIcon` | edge | Built-in icon token or image URL, rendered before the edge label. An image URL is icon-sized (14–20 px); full-size images belong in nodes. |
| `media` | node | `left`, `top` or `background`. Default `left` when an image/icon is present. |
| `imageWidth`, `imageHeight` | node | Explicit pixel size. Recommended; otherwise the layout reserves a default box and re-runs after load. |
| `x`, `y` | node | Manual position, set by the editor after a drag. The layout pins the node there. |
| `w`, `h` | node | Manual size. The editor sets these for a resized node; text may clip, so it warns. |
| `label` | edge | Label of the incoming edge. `[label]` is the preferred shorthand; `{label: ...}` remains accepted. |
| `edgeStyle` | edge | `curve`, `orthogonal` or `straight`. Default comes from the preset. |
| `edgeDash` | edge | `solid`, `dashed` or `dotted`. |
| `arrow` | edge | `end`, `both` or `none`. |
| `width` | edge | Stroke width, 1–8. |
| `fromPort`, `toPort` | edge | `auto`, `top`, `right`, `bottom` or `left`. Default `auto`. |
| `labelPos` | edge | 0–1 position of the label along the route. Default 0.5. |
| `group` | node | Nodes with the same group get a visual background box with this label. Ranking is unaffected; this is not a swimlane/cluster layout. |

Rules:

- A `kind` value must match `[a-z][a-z0-9-]{0,23}`; otherwise warn and use `action`.
- An unknown `shape` warns and uses the kind default. An unknown edge style/dash/port warns and uses
  the default.
- `w`/`h` are clamped to 40–800 px. `width` is clamped to 1–8. `labelPos` is clamped to 0–1.
- An invalid URL is dropped with `W_BAD_URL`; never pass `javascript:` or an unknown scheme to
  `<image>`. `data:` is limited to `data:image/`.
- Edge keys on a root are kept but do nothing; the parser does not error.
- `group` draws a visual box around every node with the same label. It does not affect ranking and
  is not a swimlane or cluster layout.

The `kind` string is cheap now and keeps the door open for other frameworks: `step`, `question`,
`person`, `event`. The core only gives `action` and `decision` special shapes; everything else is
CSS on `[data-kind]`.

## Model

```ts
type NodeId = string;
type Direction = "down" | "right" | "up" | "left";
type Format = "outline" | "headings";
type EdgeStyle = "curve" | "orthogonal" | "straight";
type EdgeDash = "solid" | "dashed" | "dotted";
type Arrow = "end" | "both" | "none";
type Port = "auto" | "top" | "right" | "bottom" | "left";
type Shape = "rounded" | "chamfer" | "pill" | "ellipse" | "diamond" | "none";

interface Media {
  image?: string;
  icon?: string;
  alt?: string;
  position: "left" | "top" | "background";
  width?: number;
  height?: number;
}

interface GraphDoc {
  meta: Record<string, string>;     // insertion order preserved; start/theme/direction/locale/motion
  format?: Format;                  // source format; omitted for a hand-built doc
  indent?: "spaces" | "tabs";       // writer preference; omitted means spaces
  nodes: GraphNode[];               // document order
  edges: GraphEdge[];               // document order
}

interface GraphNode {
  id: NodeId;
  text: string;
  kind: string;                     // "action" and "decision" are presets; custom tokens pass through
  shape?: Shape;
  explicitId?: boolean;             // parser bookkeeping; a hand-built node can omit it
  note?: string;
  rule?: string;
  group?: string;                   // visual group box label; does not affect ranking
  classes?: string[];
  media?: Media;
  pos?: { x: number; y: number };
  size?: { w: number; h: number };
  attrs?: Record<string, string>;
  line?: number;                    // source line, for diagnostics and the editor
}

interface GraphEdge {
  id: string;                       // stable in-memory id; `${from}->${to}:${index}`
  from: NodeId;
  to: NodeId;
  role?: "child" | "link";          // parser bookkeeping; default "link"
  label?: string;
  icon?: string;                    // edge icon
  style?: EdgeStyle;                // undefined means the preset/settings default
  dash?: EdgeDash;
  arrow?: Arrow;
  width?: number;
  ports?: { from: Port; to: Port }; // undefined means both auto
  labelPos?: number;                // default 0.5
  attrs?: Record<string, string>;
  line?: number;
}

interface Diagnostic {
  severity: "error" | "warning";
  code: string;
  message: string;                  // English default
  params?: Record<string, string | number>;
  line: number;
  column: number;
  nodeId?: NodeId;
}

interface ParseResult {
  doc: GraphDoc;
  diagnostics: Diagnostic[];
}
```

Only `id`, `text` and `kind` on a node, and `id`, `from` and `to` on an edge, are required. The
parser fills the bookkeeping fields (`line`, `explicitId`, `attrs`, `role`, `ports`, `labelPos`);
a hand-built `GraphDoc` can omit them. A hand-built graph can also omit `role`, in which case every
edge is a link — correct when there is no outline parent. This is what keeps the M8 org chart and
lore graph small.

`TreeDoc`, `TreeNode` and `TreeEdge` remain exported aliases for `GraphDoc`, `GraphNode` and
`GraphEdge`, so the public API can be renamed later without a breaking change. Do not store
`parent`: derive it from the single `role: "child"` edge into a node. One source of truth means the
editor cannot create a node with two parents by accident.

Helpers in `src/model/doc.ts`: `roots` (no child edge into the node), `sources` (no incoming edge
at all; the generic start), `parentOf`, `childrenOf`, `outgoing`, `incoming`, `getStart` (meta
`start`, else the first outline root when the doc has child edges, else the first source, else the
first node), `getDirection`, `pathFromStart` (BFS), `isReachable`, `maxDepth`, `findOverlaps`.

## Diagnostics

| Code | Severity | When |
| --- | --- | --- |
| `E_INDENT` | error | A dedent that matches no earlier level. |
| `E_DUP_ID` | error | Two nodes use the same explicit ID. |
| `E_UNKNOWN_REF` | error | A `-->` target does not exist. |
| `E_EMPTY_TEXT` | error | A node line or heading has no text. |
| `E_ATTR` | error | Malformed attribute block. |
| `E_START` | error | `start` names a missing node. |
| `E_FORMAT` | error | Unknown `format:` value. |
| `E_JUMP_NO_PARENT` | error | A jump line has no current parent. |
| `E_HEADING_DEPTH` | error | A heading uses more than six `#`. |
| `W_HEADING_SKIP` | warning | A heading jumps more than one level deeper. |
| `W_BAD_TAG` | warning | A heading tag is not a valid ID; it becomes text. |
| `W_DUP_LABEL` | warning | A heading has both `[label]` and `{label}`; the bracket label wins. |
| `W_UNREACHABLE` | warning | A node cannot be reached from the start. |
| `W_NO_OUTCOMES` | warning | A decision has no outgoing edges. |
| `W_DUP_EDGE` | warning | The same `from → to` edge appears twice; keep the first. |
| `W_UNKNOWN_ATTR` | warning | Unknown attribute key; kept anyway. |
| `W_UNKNOWN_SHAPE` | warning | Unknown shape; use the kind default. |
| `W_UNKNOWN_EDGE` | warning | Unknown edge style, dash, arrow or port; use the default. |
| `W_BAD_URL` | warning | Image/icon URL has a disallowed scheme; drop it. |
| `W_FORMAT_FALLBACK` | warning | A headings document is deeper than six; written as outline. |
| `E_INTERNAL` | error | The parser caught an unexpected error; keep what parsed. |

`E_TAB` is gone. Tabs are valid input. The parser must never throw on user text. On an internal
error, return `E_INTERNAL` with the line and keep whatever parsed. Broken files still show something.

## Writer

Canonical output, so save and re-open is stable:

1. Front matter if `meta` is not empty or the format is headings. Write known keys in this order:
   `title`, `format`, `indent`, `start`, `theme`, `direction`, `locale`, `motion`; then the
   remaining keys in insertion order. `format: headings` is written for heading documents;
   `indent: tabs` is written when the document uses tabs; spaces are the default and are omitted.
   One blank line after the front matter.
2. Outline: emit every root in document order, with the root of the start node first. Never start the
   walk in the middle of the outline: `start` is only the entry point, and its ancestors must be
   written before it. Emit each node exactly once.
3. Outline indentation uses tabs when `doc.indent` is `tabs`, otherwise two spaces. Child edges
   nest in edge order. This preserves a tab-indented file instead of silently rewriting it.
4. Link edges print first, at the child indent, as `[label] --> @a, @b` with the edge attributes.
   Use the inline `Text --> @a` form only when the node has no children and the edge has no label or
   non-default attributes. If two edges on one line need different attributes, write two lines.
5. Emit `@id` when the node was written with one, or when any edge or `start` references it.
6. Quote text that starts with `[`, `#` or `-->`, contains ` -->`, ` @` or ` {`, or has leading or
   trailing spaces. Escape `"` and `\`. `->` and `=>` are not triggers anymore.
7. Attributes: node keys first (`note`, `rule`, `group`, `class`, `kind`, `shape`, `image`,
   `imageAlt`, `icon`, `media`, `imageWidth`, `imageHeight`, `x`, `y`, `w`, `h`), then edge keys
   (`label`, `edgeIcon`, `edgeStyle`, `edgeDash`, `arrow`, `width`, `fromPort`, `toPort`,
   `labelPos`), then the rest.
   Omit empty values and defaults. Use `; ` between pairs and quote values that contain `;` or `}`.
8. Headings: write `#` repeated by depth (1–6), one space, `[label]` when the incoming edge has a
   label, `id: ` when the node was explicit or is referenced, then the text, then `{attrs}` for
   incoming-edge keys. Write node keys on their own `key => value` lines after the heading, before
   jumps and children. Always write an explicit ID when the text's first token would otherwise
   parse as a tag (for example `Note: ...`). The bracket label is the shorthand; do not also write
   `{label: ...}`. Write link jumps as inline `--> @target` after the text when the node has no
   children and all jump edges have no label or non-default attributes; otherwise write
   `[label] --> @target` lines under the heading, before its children. Put edge style/icon keys in
   the trailing `{...}` block for child edges, or in the jump line attrs for link edges.
9. If a heading document is deeper than six, write it as outline instead, set `format` to outline
   and return `W_FORMAT_FALLBACK` from `stringifyChecked`. `stringify` returns the outline text.
10. One final newline. No trailing spaces.

Invariant: parsing a written document yields the same nodes, edges, metadata and IDs. Format may
fall back only when headings cannot represent the depth. `stringify` is idempotent for every fixture.
Use `stringifyChecked(doc, options)` in the editor so the fallback warning is visible;
`stringify(doc, options)` returns the text for downloads and tests.

Comments are not preserved in v1. The writer rewrites the canonical form. Say so in the docs.
Preserve comments only if it fits in under an hour at the end of the milestone.

## Steps

- [ ] Write `src/model/types.ts` and `src/model/doc.ts` with the helpers above.
- [ ] Write the normalization pass: BOM, CRLF, tabs to columns, common indent. Test tabs and mixed
      indentation before anything else.
- [ ] Write the parser in four passes: front matter, format select, line tree (outline or headings),
      resolve edges/IDs. Keep each pass small and readable.
- [ ] Build the indentation stack, heading stack and jump-line handling. Test bad dedents, skipped
      headings, empty headings and jumps with no parent.
- [ ] Add attributes, quoting, decisions, media and edge styles.
- [ ] Add all diagnostics with line and column. Add `nodeId` when known.
- [ ] Write `src/parser/stringify.ts` with both canonical forms and `stringifyChecked`.
- [ ] Add fixtures:
      `simple-turn` (linear), `branch-loop` (the outline above), `headings-turn` (the heading
      above), `headings-merge`, `tabs-mixed`, `attrs`, `media`, `edge-styles`, `deep-headings`,
      `wide` (a 40-node flow) and one invalid file per error code.
- [ ] Add a generated 200-node file in the test, not in the repo.
- [ ] Gate: hand-write the turn tree for Catan and for one Pandaqi game, once in each format. Read
      them aloud. If either format is hard to follow, change it now.

## Tests

- Parse each valid fixture: node count, edge count, labels, kinds, shapes, media, edge styles, start,
  direction, format.
- `branch-loop` and `headings-turn` produce the same graph (ignore line numbers and format).
- Forward references, multiple roots, merges, self-loops and cycles.
- Auto IDs: expected slugs, collisions, punctuation-only text. Heading tags win over auto IDs.
- Tabs: a tab child under a space parent, a space child under a tab parent, and a mixed file all
  produce the intended hierarchy. A tab after a space advances to the next multiple of four.
- A tab-indented fixture round-trips with tabs; `indent: tabs` forces tabs; a mixed fixture uses
  the first indent style for output.
- `->` and `=>` survive unquoted in node text. `-->` in text must be quoted and survives a round trip.
- Headings: same-level sibling, deeper child, dedent, skipped level warning, tag with colon, text
  with a second colon, prose ignored, jump under a heading, multiple roots, depth >6 error.
- `[yes]` labels the incoming edge; `[yes] move: Move the robber` parses as label + ID + text.
  `{label: "yes"}` still parses, and `W_DUP_LABEL` fires if both are present.
- Inline `-->` on a heading works with one or many targets; a trailing node `{attrs}` still applies
  to the heading, and the inline jump keeps default edge attributes. A separate `[label] -->` line
  with edge attributes still works.
- Heading attribute lines set node and incoming-edge fields; keys are case-insensitive; quoted
  values, unknown keys as prose and a later line overriding an inline block are tested.
- Every diagnostic code fires on its fixture with the right line.
- Round-trip: idempotent `stringify` for every valid fixture, in both formats. Switching format on
  the same document round-trips.
- A start node in the middle of the outline writes its whole root and re-parses to the same graph.
- A custom `kind`, `shape`, `group`, image, edge icon and edge style round-trip; invalid values
  warn and fall back.
- Front matter: quoted values, values with colons, unknown keys, no front matter.
- `stringifyChecked` reports `W_FORMAT_FALLBACK` for a seven-level heading document and returns
  parseable outline text.
- Parse a 200-node document in under 50 ms; print the time, do not fail the build on a slow machine.
- `tests/unit/architecture.test.ts` still passes (parser imports only the model and message keys).

## Cut line

- No full Markdown. Inline `**bold**` and `*italic*` in node text only; no lists, links, tables,
  blockquotes or HTML in text.
- No setext headings and no heading level beyond six.
- No paragraphs as notes in heading mode; use a `note => ...` line or `{note: ...}`.
- No multi-line node text. Use `note`.
- No nested metadata, lists or includes.
- No swimlane/cluster layout. `group` draws a visual box only; ranking is unchanged.
- No comment preservation.
- No localization of the parse result beyond the message table; codes stay stable.

## Done when

- Every valid fixture parses with zero errors and stringifies idempotently.
- The outline and heading fixtures produce the same graph.
- Every error code has a test.
- The Catan and Pandaqi trees are readable in both formats.
- `bun run test:unit` passes and the parser has no DOM import.
