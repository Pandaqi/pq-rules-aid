# Editor

The editor is a separate entry. Pages that only show a tree never download it.

```ts
import { GameTree } from "@pandaqi/pq-gametrees";
import { enableEditing } from "@pandaqi/pq-gametrees/editor";
import "@pandaqi/pq-gametrees/style.css";

const tree = new GameTree(host, { text });
const editor = enableEditing(tree, { storage: true });
```

`enableEditing` adds an Edit button, switches the controller to edit mode and returns a
handle:

```ts
editor.enable();
editor.disable();
editor.isEnabled;          // boolean
editor.getText();          // canonical text
editor.getDoc();           // the current document
editor.select("turn");     // select and open the panel
editor.destroy();
```

If the toolbar is hidden, call `editor.enable()` yourself. The core exposes
`setMode("edit")`; all edit UI lives in the editor entry.

## Direct gestures

The graph itself is the editor. There is no separate dialog for common work.

- **Move**: drag a node. It snaps to 8 px and becomes pinned. The panel shows the pin and
  offers "Reset position".
- **Resize**: drag the square at the bottom-right. Double-click it to return to automatic
  size.
- **Type**: double-click a node and type over it. Enter or blur saves, Escape cancels.
- **Add**: double-click empty space. A new step appears at that point, ready to type.
- **Link**: hover a node and drag its round handle onto another node. A dashed line
  follows the pointer. Alt+drag anywhere on a node does the same. Release on the target
  to connect. Drop on empty space to create a new connected step there. Drop on the same
  node to make a self loop.
- **Split a line**: double-click it. A new step appears in the middle and the line becomes
  two edges.
- **Inspect a line**: click it. The edge panel shows the label, style, dash, arrow, ports
  and both endpoints. Press Delete to remove it.
- **Remove a node**: select it and press Delete. Undo restores it. Its children become roots.
- **Connect without dragging**: the Connect button, then click the target. Escape cancels.
- **Sever by dragging**: pull a line away from its place by about 20 px. It is removed
  when you let go. A click without movement still selects it.
- **Sever**: delete the edge, or delete the node.

Below 720 px the panel becomes a bottom sheet. The canvas keeps its full width.

## The panel

One panel for the selection. It offers:

- Text, Kind, Shape, Note, Rule (with a datalist when a rulebook is present), Class chips,
  Group, Start and Media (URL, icon, alt, position, size). No upload.
- Outgoing edges as rows with label, icon, target, style, dash, arrow and ports. Incoming
  edges are read-only.
- Add link (a select of every node), Delete with a two-click confirmation, Reset position.
- Format (outline or headings), and the Save/Share area: Download, Copy text, Share link,
  Load file, Print, SVG, PNG.

Above 720 px the panel is a left rail: the canvas shrinks to fit, so no node or handle
hides under it. Display settings stays usable.

## Undo, drafts and files

- `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`. 50 snapshots. A text field takes one snapshot on focus
  and commits one change on blur.
- The canonical text autosaves to `localStorage` under `pq-gametrees:<key>` after 300 ms.
  On open, a restore bar appears if a draft differs from the source. It never overwrites a
  `src` tree silently.
- "Saved locally at HH:MM" appears in the panel; the status line is a hidden live region.
- `src` documents are read-only on disk. A banner says to download the changes.
- Load a file with the button or drop it on the tree. Invalid text shows a diagnostic and
  Download still works.

## Format switching

Outline ↔ headings rewrites the document and keeps the graph. A tree deeper than six
levels cannot be headings: the writer falls back to outline and the editor explains why.
Add child and add link work in both formats.

## Share links

`Share link` puts `#pq-tree=<base64url(text)>` in the URL. A page with
`GameTree` reads that hash before `text` or `src`, shows "Shared tree" and offers a
download. The limit is 8,000 characters; above that the editor says to download instead.
The text keeps `format: headings` when needed.

## Security

Text is inserted as text, never HTML. Share links are parsed and length-limited. Image and
icon URLs pass the same scheme check as the parser. `localStorage` values are parsed, not
trusted.

## Keyboard and mobile

Undo, redo, Delete and Escape (cancel connect, inline edit, link drag) and Enter (commit
inline text) all work. Delete on the canvas removes the selection at once; undo is the
safety net. The panel's remove button keeps its two-click confirmation. Every panel
control has a label and a logical tab order. Drag and resize use pointer events with
`setPointerCapture`.
