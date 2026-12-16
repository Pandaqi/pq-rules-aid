# Print and export

A tree can go on one sheet for the table. You can also save it as an SVG or PNG image.

## Print one tree

Click **Print** in the tree toolbar, or call:

```ts
tree.print()
```

The tree is scaled to one A4 page. The helper also does these things:

- It switches to the tree view.
- It shows the full tree, even when the short view is active.
- It adds the `pq-printing` class to the host.
- It sets the page to A4 with 10 mm margins.
- It opens the browser print dialog.
- It restores the view after the dialog closes.

The print stylesheet does three things:

- It hides the tree toolbar.
- It forces a black-on-white palette.
- It removes node shadows and background images.

The library does not add a title, a player count or a page URL.
Add your own heading in HTML if you want one.
Surrounding page content prints too.
Add your own CSS to hide it.

Close the **Display settings** panel, the detail card and walk mode before you print.
The toolbar hides itself.
These panels do not.

## Page orientation

The tree chooses the paper direction from the tree direction:

| Tree direction | Paper |
| --- | --- |
| `down`, `up` | Portrait |
| `left`, `right` | Landscape |

A wide ruletree often reads better with `direction: "right"`. It prints in landscape.

Set the direction in the front matter, in the display settings, or in the constructor:

```ts
new RulesAid(host, { text, direction: "right" })
```

## Large trees

The print helper always fits the tree on one page. There is no automatic page split.

When the fit needs a scale below 0.55, a warning appears before the dialog opens.
The text may be too small to read.
These options help:

- Split the tree into two smaller trees.
- Rotate the tree to a landscape direction.
- Print the source text instead and use the tree on screen.
- Export an SVG and print it from a vector editor at a larger size.

A diagram cut across two pages is usually worse than a small one. Check the print preview before you print a full sheet.

## Export SVG

```ts
tree.downloadSVG()
```

- The export contains the full tree, even in the short view.
- The text stays as text, so it prints sharply at any size.
- The file gets the tree title as its name.
- The current surface color becomes the background.

SVG is the best choice for print shops, posters, and further editing.

## Export PNG

```ts
await tree.downloadPNG()
```

- The image is drawn at 2x scale.
- A remote image can block the canvas. Browsers then refuse the export.
- The status line shows an error when that happens. Use SVG instead.

PNG is best for a quick image in a chat or a slide.

## Save as PDF

1. Open the print dialog.
2. Choose **Save as PDF** as the printer.
3. Check the preview.
4. Save the file.

The package has no PDF library and no server render. The browser print engine gives the best text quality.

## Print tips

- Use **Portrait** for a tall tree and **Landscape** for a wide tree.
- Set the scale to **100%**. The helper already fits the tree.
- Turn off browser headers and footers. They add the page URL and date.
- Use **Default** margins. The helper sets 10 mm.
- Check the preview before you print a class set.
- Keep the "not official rules" note when you print a summary of someone else's game.

The page size is A4.
The helper has no option for Letter or A3.
Choose the paper in the print dialog if your printer needs another size.
Check that the tree still fits.

## Print CSS for your page

The tree uses `@media print` to hide its own toolbar.
It also forces a light palette.
Add your own print block to hide the rest of the page:

```css
@media print {
  .site-header,
  .site-footer,
  .no-print {
    display: none !important
  }
}
```

The host also gets the `pq-printing` class while the dialog is open. You can use it for one-off rules:

```css
@media print {
  .pq-tree.pq-printing {
    padding: 0
  }
}
```

## Gallery print

A gallery page adds its own print header with the title, players, time and page URL.
It hides the navigation, filters, source block and footer.
A left-to-right tree prints in landscape.

## Technical details

```ts
import { printTree } from "@pandaqi/pq-rules-aid"

const scale = printTree(host, tree.svg!, "right", { messages: tree.messages })
```

- `printTree` reads the SVG viewBox and the page size.
- It returns the scale it used.
- It writes a `<style id="pq-print-page">` block with `@page`.
- It cleans up on `afterprint`.
- `tree.print()` wraps this call and also restores the short view.

The SVG and PNG helpers use the same full-view restore as print. A short view never limits an export.
