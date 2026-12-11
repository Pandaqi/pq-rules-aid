# Edit in the page

The editor is a separate entry.
Pages that only show a tree never download it.

```ts
import { GameTree } from "@pandaqi/pq-gametrees"
import { enableEditing } from "@pandaqi/pq-gametrees/editor"
import "@pandaqi/pq-gametrees/style.css"

const tree = new GameTree(host, { text })
const editor = enableEditing(tree, { storage: true })
```

`enableEditing` adds an Edit button, switches the tree to edit mode and returns a handle.

```ts
editor.enable()
editor.disable()
editor.isEnabled
editor.getText()
editor.getDoc()
editor.select("turn")
editor.destroy()
```

If the toolbar is hidden, call `editor.enable()` yourself.

## Edit with the mouse

- **Move** a node by dragging it. It snaps to 8 px and becomes pinned.
- **Resize** a node with the square at the bottom-right.
- **Type** over a node by double-clicking it. Enter or blur saves. Escape cancels.
- **Add** a step by double-clicking empty space.
- **Link** two nodes by dragging the round handle on a node. Alt+drag does the same.
- **Drop on empty space** to create a connected step there.
- **Split a line** by double-clicking it.
- **Remove a node** by selecting it and pressing Delete.
- **Remove an edge** by opening it and pressing Delete, or by dragging it away.

Undo is the safety net for all of these.

## The panel

The panel shows the selection.

- Text, kind, shape, note, rule, class, group and start.
- Media: URL, icon, alt, position and size.
- Outgoing edges as rows with label, icon, target, style, dash, arrow and ports.
- Incoming edges as read-only rows.
- Add link, Delete and Reset position.
- Format, Download, Copy text, Share link, Load file, Print, SVG and PNG.

- Above 720 px the panel is a left rail.
- The canvas shrinks to fit, so no node hides under the panel.
- Below 720 px the panel becomes a bottom sheet.

## Undo and drafts

- `Ctrl+Z` or `Cmd+Z` undoes.
- `Ctrl+Shift+Z` or `Cmd+Shift+Z` redoes.
- The editor keeps 50 snapshots.
- A text field takes one snapshot on focus and commits one change on blur.

The canonical text is saved to `localStorage` under `pq-gametrees:<key>` after 300 ms.
On open, a restore bar appears if a draft differs from the source.
It never overwrites a `src` tree without asking.

`src` files are read-only on disk.
A banner says to download the changes.

## Load and save

| Action | Result |
| --- | --- |
| Download | A `.gametree` or `.gametree.md` file in the current format |
| Copy text | The canonical text on the clipboard |
| Share link | `#pq-tree=<base64url(text)>` in the URL |
| Load file | A file picker, or drop a file on the tree |
| Print | The current document on one page |
| SVG or PNG | The current document as an image |

A share link is limited to 8,000 characters.
Above that the editor says to download the file instead.
The text keeps `format: headings` when the tree uses it.

## Switch format

Outline and headings are two views of the same graph.

- Switching to headings rewrites the document.
- A tree deeper than six levels cannot use headings.
- The writer then falls back to outline and the editor explains why.

Add child and add link work in both formats.

## Errors

The parser never throws on user text.
A broken file shows a banner with the severity, the message and the line.
Click a row to select the node.

Export and share stay available with errors.
Your text is not lost.

## Keyboard

- `Ctrl+Z` and `Ctrl+Shift+Z` for undo and redo.
- `Delete` removes the selection. Undo brings it back.
- `Escape` cancels connect, inline edit or a link drag.
- `Enter` commits inline text.

Every panel control has a label.
The tab order follows the panel.

## Security

- Text goes into the DOM as text, never as HTML.
- Share links are parsed and length-limited.
- Image and icon URLs pass the same scheme check as the parser.
- `localStorage` values are parsed, not trusted.
