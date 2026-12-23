# Edit in the page

The editor lets a reader change the tree on the page. It is a separate entry. Pages that only show a tree never download it.

## Open the editor

Click **Edit** in the tree toolbar.
The tree switches to edit mode and the panel opens.
On a wide screen the panel is a left rail.
On a narrow screen it sits under the tree.
Click **Done** to close it.

The gallery uses the same editor. Its Edit button loads the editor only when someone clicks it.
The gallery also has a [new tree page](https://rulesaid.pandaqi.com/new/) to start from scratch.

## Common actions

| Goal | Do this |
| --- | --- |
| Change text | Double-click a node, type, then press Enter or click outside |
| Add a step | Double-click empty space, or select a node and click **Add child** |
| Add a step on a line | Double-click the line |
| Move a node | Drag it. It snaps to 8 px and becomes pinned |
| Resize a node | Select it and drag the square handle at the bottom-right |
| Link two steps | Drag the round handle onto another node, or Alt+drag the node |
| Link from the panel | Select a node, click **Connect**, then click the target node. Escape cancels |
| Link to empty space | Drag the round handle to empty space. A connected step is created there |
| Make a loop | Drop the round handle on the same node |
| Cut a line | Drag the line away from its target |
| Remove a step | Select it and press Delete, or click **Delete node** twice |
| Undo | Press `Ctrl+Z` or `Cmd+Z` |

A pinned node keeps the position you gave it.
Use **Reset position** to remove the pin.
Use **Reset layout** to remove every pin and size in the tree.

## The panel

The panel follows the selection.

### For a node

- **Text**, then **Add child** and **Connect**.
- **Note** and **Order number**.
- **Appearance** (folded): kind, shape, class, group, rulebook section, image and icon.
- **Connections** (folded): set as start, outgoing, incoming and add link.
- **Delete node** and **Reset position**.

The order number is the badge on the step. It does not change the links.

### For an edge

Click a line to select it. The panel then shows:

- The two steps at its ends.
- Label, icon, style, dash, and arrow.
- The `from` and `to` ports.
- **Delete edge**.

### Around the fields

- **Undo** and **Redo** stay at the top of the panel.
- **File and export** (folded): **Download**, **Copy text**, **Share link**, **Load file**, **Print**, **SVG**, **PNG**, **Reset layout** and the format selector.
- **Help** (folded): the two syntax forms.

An edit keeps your zoom and place in the tree.

## Panel layout

- Above 720 px wide, the panel is a left rail. The canvas shrinks, so no node hides under it.
- At 720 px or narrower, the panel sits under the tree.
- The display settings keep their own panel on the right.
- The editor adds a hidden live region for status messages.

## Undo and drafts

- `Ctrl+Z` or `Cmd+Z` undoes.
- `Ctrl+Shift+Z` or `Ctrl+Y` redoes.
- The editor keeps 50 snapshots.
- Edits are committed when a field loses focus or you press Enter.
- The canonical text is saved to `localStorage` after 300 ms.

A restore bar appears when a draft differs from the source.
**Restore** loads the draft.
**Discard** removes it.
The editor never replaces the source without that choice.

A tree loaded from `src` is read-only on disk.
The panel says to download your changes.
A tree from a share link says where it came from.

## Save and share

| Action | Result |
| --- | --- |
| Download | A `.ruletree` or `.ruletree.md` file in the current format |
| Copy text | The canonical text on the clipboard |
| Share link | `#pq-tree=<base64url>` in the address bar |
| Load file | A file picker, or drop a file on the tree |
| Print | The full tree on one page |
| SVG or PNG | The full tree as an image |

- A share link is limited to 8,000 characters. Above that, download the file.
- If the clipboard is blocked, the share link is still in the address bar.
- The file name comes from the tree title. It falls back to a generic name.
- The text keeps `format: headings` when the tree uses it.

## Switch format

Outline and headings are two views of the same graph.

- Switching rewrites the document.
- A tree deeper than six levels cannot use headings.
- The editor says why and keeps the outline form.

**Add child** and **Add link** work in both formats.

## Problems

The panel lists parse problems with their line and column.

- The first 20 problems are shown.
- Click a problem with a node to select that node.
- Export, copy, and share stay available while problems exist.
- Your text is not lost.

The tree also shows a short error banner above the canvas. It names the first lines that need a fix.

## Keyboard

| Key | Action |
| --- | --- |
| `Ctrl+Z`, `Cmd+Z` | Undo |
| `Ctrl+Shift+Z`, `Ctrl+Y` | Redo |
| `Delete`, `Backspace` | Remove the selected node or edge. The first Delete asks for confirmation |
| `Escape` | Cancel a link, an inline text edit, or connect mode |
| `Enter` | Commit a field or inline text |
| `Shift+Enter` | A new line in a multi-line note |
| Arrow keys | Move focus between nodes |
| `Tab` | Move through the panel and the toolbar |

Every panel control has a visible label or an accessible name.

## Put the editor on your page

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"
import { enableEditing } from "@pandaqi/pq-rules-aid/editor"
import "@pandaqi/pq-rules-aid/style.css"

const tree = new RulesAid(host, { text })
const editor = enableEditing(tree, { storage: true })
```

`enableEditing` adds the Edit button and opens the editor at once. It returns a handle:

```ts
editor.enable()
editor.disable()
editor.isEnabled
editor.getText()
editor.getDoc()
editor.select("turn")
editor.destroy()
```

With `toolbar: false`, there is no Edit button.
The editor still opens.
Use `editor.disable()` and `editor.enable()` from your own controls.

### Options

| Option | Meaning |
| --- | --- |
| `text` | Canonical text to start from |
| `src` | Source URL, for a tree loaded from a file |
| `filename` | File name for format inference |
| `format` | `outline` or `headings` |
| `storage` | Keep a local draft. Default `true` |
| `docKey` | Storage key. Defaults to `src`, else a hash of the text |
| `onChange` | Called after every committed edit |

### Handle

| Member | Effect |
| --- | --- |
| `enable()` | Open the editor |
| `disable()` | Close the editor and return to read mode |
| `isEnabled` | `true` while the editor is open |
| `getText()` | Current canonical text |
| `getDoc()` | Current document |
| `select(id)` | Select a node |
| `destroy()` | Remove the editor, its panel, and its listeners |

Read the [API reference](/reference/api) for the pure document operations.

## Security

- Node text goes into the DOM as text, never as HTML.
- Image and icon URLs pass the same scheme check as the parser.
- Share links are decoded and length-limited.
- Local storage values are parsed, not trusted.
