# Print and export

Print puts one tree on one sheet. The toolbar Print button calls `tree.print()`, which
adds `pq-printing` to the host and opens the browser print dialog. The stylesheet removes
the toolbar, panel, walk bar and print hint, and scales the tree to fit.

## Page setup

- A4 portrait, unless `direction` is `right` or `left`; the gallery uses landscape for
  those.
- The title, players, page URL and the "not official rules" note come from the page, not
  from the tree. Keep that note.
- A very large tree shows a hint before the dialog. A scale below 0.55 means the text will
  be small; split the tree or print the source instead.

```ts
tree.print();             // same as the toolbar button
```

## SVG

```ts
tree.downloadSVG();
```

The SVG is self-contained for text, shapes and local images. Remote images stay remote
URLs; a viewer without network access shows a gap. Fonts fall back to the browser's stack
unless you embed them yourself.

## PNG

```ts
await tree.downloadPNG();  // 2x scale
```

PNG draws the SVG onto a canvas. A remote image without CORS headers taints the canvas.
The export then stops and shows the error in the status line. Use local or CORS-enabled
images for PNG.

## Print from the gallery

The gallery page has its own Print button. It calls the same print path and prints the
page title, the metadata and the tree. It does not print the site navigation, the source
block or the footer.

## One sheet

The print fit measures the tree and the page box. If the tree is taller than the page, it
scales down; below 0.55 the hint appears. There is no automatic page split: a diagram cut
across two pages is worse than a small one.

## PDF

Use the browser's print dialog and choose "Save as PDF". There is no PDF library in the
package, and no server render.
