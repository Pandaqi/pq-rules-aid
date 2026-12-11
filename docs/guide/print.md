# Print and export

You can print a tree on one sheet.
You can also save it as SVG or PNG.

## Print

Use the Print button in the toolbar, or call:

```ts
tree.print()
```

The method adds `pq-printing` to the host and opens the browser print dialog.
The print stylesheet removes the toolbar, the panels and the walk bar.
It scales the tree to one page.

The page title, the player count and the page URL come from your page, not from the tree.
Keep the "not official rules" note when you print a summary.

## One page

A very large tree shows a hint before the dialog.
A scale below 0.55 means the text will be small.
Split the tree or print the source instead.

There is no automatic page split.
A diagram cut across two pages is worse than a small one.

## SVG

```ts
tree.downloadSVG()
```

The SVG contains the tree as vectors.
Text stays text, so it prints sharply.

## PNG

```ts
await tree.downloadPNG()
```

PNG is drawn at 2x scale.
If a remote image taints the canvas, the export stops and the status line explains why.

## PDF

Use the browser print dialog and choose "Save as PDF".
The package has no PDF library and no server render.
The browser's print engine gives the best text quality.

## Gallery print

A gallery page prints the title, the players, the tree, the page URL and the short note.
It does not print the navigation, the source block or the footer.
A left-to-right tree prints in landscape.
