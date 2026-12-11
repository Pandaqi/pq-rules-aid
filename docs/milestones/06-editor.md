# M6 — Editor and sharing

> **Status:** done. Editor operations, drafts, share links and the editor e2e pass.

**Goal:** edit a tree in the page, without a build step. Fix a typo, add a step, connect it, restyle it, undo, save a draft, and share or download the result.

**Time:** one day. **Depends on:** [M1](01-format-parser.md), [M4](04-interaction.md). **Unlocks:** [M7](07-gallery.md).

Part of the [roadmap](../../ROADMAP.md).

## Island

The editor is a separate entry: `src/editor.ts`. The core never imports it, so pages that only show a
tree do not download the editor.

```ts
import { GameTree } from "@pandaqi/pq-gametrees";
import { enableEditing } from "@pandaqi/pq-gametrees/editor";

const tree = new GameTree(el, { text });
const editor = enableEditing(tree, { storage: true });
```

`enableEditing` adds an Edit button to the toolbar, switches the controller to `edit` mode, builds
the panel, binds keys, and returns a handle with `enable()` and `disable()`. If the toolbar is hidden,
the host calls `editor.enable()` itself. The core exposes `setMode("edit")`, selection and
`render()`; all edit UI lives in the editor entry.

The editor reuses the display settings panel from M4. It does not fork the theme controls.

## Pure operations first

`src/model/ops.ts`, all immutable, all tested without a DOM:

```ts
addNode(doc, { parentId?, text, kind? }) -> { doc, id }
updateNode(doc, id, patch)                 // text, note, kind, shape, classes, rule, media
removeNode(doc, id)                        // its children become roots
addEdge(doc, from, to, label?)             // role: "link"; no duplicates
removeEdge(doc, from, to)                  // a removed child edge makes a root
moveNode(doc, id, pos | null)              // pin or unpin
resizeNode(doc, id, size | null)           // w/h or automatic
setStart(doc, id)
setMeta(doc, key, value | null)
```

Rules:

- Return new objects; never mutate the input. Undo depends on this.
- Keep `doc.nodes` in document order. A new child goes after the parent's last existing child;
  a new root goes at the end.
- Generate a readable auto ID from the text; dedupe with `-2`. Set `explicitId: false`.
- Prevent a duplicate `from → to` edge (same as the parser warning).
- Removing a node removes every edge that touches it. Its children become roots, so no text is lost.
- A decision node with no outcomes is allowed; the validation panel warns.
- Keep the document's format; the writer handles outline vs headings. Do not silently switch format
  on an edit.

Tests: add/update/delete, child becomes root, edge removal, pin/unpin, resize, no mutation, unique
IDs, undo equality.

## Edit mode

- Hover and trace are off. Clicking a node selects it and opens the panel. Clicking the background
  clears the selection.
- Drag a node body to move it. Snap to 8 px. Write `x`/`y` to the node (pinned). Show a pin icon.
- Drag a resize handle (bottom-right) to set `w`/`h`; double-click the handle to return to automatic
  sizing. Text that would clip is flagged in the panel, not silently cut.
- Double-click a node to edit its text inline: a `<textarea>` or `<input>` over the box, same font,
  same width. Enter or blur commits, Escape cancels.
- Do not rebuild the SVG on every keystroke. Commit on blur/Enter, then re-layout and re-render.

## Toolbar

`Edit` (or `Done`), Undo, Redo, Add child, Connect, Delete, Reset layout, Save, Share, Print.
Disabled states follow the selection and the undo stack. Every button has an `aria-label` and a
title. Keep the read toolbar's Fit, zoom, rotate, Display and view buttons.

## Panel

One panel, rebuilt only when the selection changes. The content section:

- **Text** — textarea, two rows, auto-grow.
- **Kind** — Auto / Action / Decision / Other. Auto derives from a trailing `?`; Other is a free
  text token for custom kinds.
- **Shape** — Auto / Rounded / Chamfer / Pill / Ellipse / Diamond / None. This is the shape override;
  Auto follows the kind.
- **Note** — textarea, three rows.
- **Rule** — text input. If pq-rulebook is present, a datalist of section IDs and heading texts.
  Otherwise free text. Show a hint: "The heading ID from your rulebook, e.g. gameplay."
- **Class** — chips for `warn`, `tip`, `muted`.
- **Group** — optional text. Nodes with the same value get a visual box; it does not re-rank them.
- **Media** — image URL, icon token/URL, alt text, position (left/top/background), width/height.
  No upload; the editor only stores URLs. A broken image shows a placeholder and a warning.
- **Start** — "Set as start".
- **Outgoing** — one row per edge: label input, icon token/URL, target text, style
  (curve/orthogonal/straight), dash, arrow, ports, and a delete button. This is more usable than
  clicking a thin curve, and it works with a keyboard.
- **Incoming** — read-only: parent/link sources and the incoming edge style. No reparenting here.
- **Add link** — a `<select>` of all nodes plus an Add button. This is the keyboard path for making
  connections; the click-click Connect tool is the fast path.
- **Delete** — two-click confirmation: "Delete 'Build'? Its 2 children become roots." No `confirm()`.
- **Reset position** — shown only when the node is pinned or resized.

Edge selection: clicking an edge (12 px transparent hit area) opens a small edge panel with label,
style, dash, arrow, ports, endpoints and Delete. Keep both ways.

## Format and syntax

The document has a format (`outline` or `headings`). Add a "Format" control in the Save/Share area:

- Switching to `headings` rewrites the document with `stringifyChecked(doc, { format: "headings" })`.
  If the graph is deeper than six, the writer falls back to outline and the editor shows the
  `W_FORMAT_FALLBACK` message with an explanation. Do not switch silently.
- Switching to `outline` always works.
- The syntax help drawer shows one small example of each format and a link to the docs. It includes
  the `[yes]`/`[no]` label prefix and an inline heading jump. It is text, not a live playground.
- Add child / add link work in both formats; the writer chooses the indentation or the heading level.

## Connect mode

1. Press Connect or "Link from here".
2. The panel says "Click the target node. Esc cancels." Hover highlights valid targets.
3. Click a node: add a link edge, select the target, exit connect mode.
4. Clicking the same node adds a self-loop? Disallow in the UI (the format allows it, the editor
   does not). Clicking a node that already has an edge shows a short "Already connected" message.

Do not reparent by dragging. To change the outline, delete the child edge and add a link, or rebuild
that part of the text. Keep the scope small.

## Undo, redo, drafts

- Snapshot the document before each committed operation. Keep 50 snapshots. `Ctrl/Cmd+Z`,
  `Ctrl/Cmd+Shift+Z`. Buttons mirror the state.
- Text fields take a snapshot on focus, then commit one change on blur if the value changed. Do not
  push a snapshot per keystroke.
- Autosave the canonical text to `localStorage` under `pq-gametrees:<docKey>`, debounced 300 ms.
  `docKey` is the `src` URL when there is one, else a short hash of the original text.
- On open: if a draft exists and differs from the source, show a restore bar before applying it:
  "Unsaved changes from earlier. Restore / Discard." Never silently overwrite a `src` tree.
- Show "Saved locally" with a timestamp. No beforeunload prompt; the draft is the safety net.
- `src` documents are read-only on disk. The editor still changes them in memory. Show a banner:
  "Loaded from a file. Download to keep changes."

## Save, export, share

| Action | Result |
| --- | --- |
| Download | `.gametree` or `.gametree.md` file from `stringify(doc)`, matching the current format |
| Copy text | Canonical text on the clipboard |
| Share link | `#pq-tree=<base64url(utf8 text)>` in the URL |
| Load file | File input and drag-drop a `.gametree` or `.gametree.md` file onto the tree |
| Print | The current document, one page |
| SVG / PNG | The current document, via M3 |

Share links:

- Encode with `TextEncoder` → binary string → `btoa` → replace `+ / =` with `- _` and drop padding.
  Decode in reverse and validate with the parser.
- Limit to 8,000 characters. Above that, show "This tree is too large for a link. Download it
  instead." Do not ship a half-working link.
- On load, the controller checks `location.hash` for `pq-tree` before `src`. Show a small "Shared
  tree" note and a Download button.
- Compression with `CompressionStream` is a later nicety. Do not add a library.
- The share text carries `format: headings` when needed, so a heading tree reopens in the same
  syntax.

## Errors and validation

- Re-parse after every commit. Keep the last valid document for the canvas if the new text fails
  hard; the parser is best-effort, so usually render what it returns.
- A banner lists errors and warnings: severity, localized message, line. Click a row to select the
  node or scroll to the line. Cap the list at 20 with "and N more".
- Export and share stay available even with errors. Never lose the user's text.
- Empty documents: a friendly "Add your first step" card with one button. Do not show a blank SVG.
- A node with an image that fails to load gets a placeholder, not a crash; the panel offers the URL.

## Keyboard and mobile

- `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Delete` on a selected node (with confirmation), `Escape` to
  cancel connect/inline edit, `Enter` to commit.
- All panel controls have labels; tab order follows the panel.
- At 360 px, the panel becomes a bottom sheet and the toolbar wraps. Test one real phone width.
- Drag and resize use pointer events with `setPointerCapture`; cancel on Escape.
- The display settings panel from M4 remains usable in edit mode.

## Security

- Text goes into the DOM as text, never HTML. Share links are untrusted input: parse, limit length,
  and never evaluate.
- `src` fetches are normal `fetch` calls; no proxying.
- localStorage values are parsed, not trusted.
- Image/icon URLs go through the M1 scheme check. The editor does not accept `javascript:` and does
  not render raw SVG from a URL.

## Tests

- Ops: every function, immutability, undo equality.
- Playwright: edit text, add a child, connect two nodes, delete a node, undo/redo, export text and
  re-import it; the graph is equal.
- Shape, image, icon, edge style, dash and ports round-trip through the editor and the text.
- A group label round-trips through the editor and the text; two nodes with the same group render
  one box.
- Switching format outline → headings → outline preserves the graph; a 7-level graph shows the
  fallback warning and saves as outline.
- Reload restores the draft; Discard restores the source.
- Share link round-trips, including a Unicode title and a heading-format document. Over 8,000 chars
  shows the limit message.
- Invalid text shows a diagnostic and still allows download.
- Keyboard-only: select, edit, add child, save. No mouse.
- Architecture test: `src/index.ts` does not import `src/editor.ts`; `dist/editor.js` exists.
- axe on the editor demo: no serious or critical issues.
- The core does not import the editor: `dist/index.js` has no editor code, the architecture test
  passes, and `dist/editor.js` is a separate entry.

## Cut line

- No multi-select, subtree copy/paste, alignment guides, image upload, or a custom shape path editor.
  Shape presets and URLs only.
- No collaborative editing and no server save.
- No URL compression, no version history beyond 50 undo steps.
- No drag-to-reparent. Connect + the outgoing list is enough.
- No rich-text editor. Plain text and bold/italic markers only.
- No drag-into-group or swimlane layout; the Group field is a visual label.

## Done when

- A non-programmer can fix a typo, add a step, connect it, restyle a node, undo a mistake, download
  the file, and share a link, without reading the docs.
- A broken file gets a clear message and never a blank page.
- Both syntaxes can be edited and saved, including the depth fallback warning.
- The editor is a separate bundle and the core imports nothing from it.
- All operation tests and the Playwright editor flow pass.
