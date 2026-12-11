# Images and icons

A node can carry an image, an icon or a background texture.
An edge can carry a small icon next to its label.

The tree stores URLs and tokens.
There is no upload.

## Add an image to a node

```text
Attach the release note @docs {image: "./banner.svg"; imageWidth: 96; imageHeight: 32; media: top; imageAlt: "Release banner"}
```

| Field | Meaning |
| --- | --- |
| `image` | URL. `http`, `https`, `data:image/*` and relative paths are allowed |
| `imageWidth`, `imageHeight` | Reserved space in pixels |
| `media` | `left`, `top` or `background` |
| `imageAlt` | Alt text. Use an empty value for decoration |
| `icon` | A built-in token or a safe image URL |

Give the size when you can.
The layout reserves the box, so the text does not move when the image loads.

A broken image shows a placeholder frame.
The editor keeps the URL so you can fix it.

## Add an icon

```text
Roll the dice {icon: arrow}
```

The built-in set is small on purpose:

`start`, `end`, `person`, `question`, `warning`, `info`, `check`, `cross`, `arrow`.

A custom preset can add tokens:

```ts
const preset: Preset = {
  id: "flow",
  icons: { ship: ["M4 12 L20 4 L14 20 L11 13 Z"] },
}
```

The value is one or more SVG path strings in a 24 by 24 box.
The paths use the theme's ink colour.

## Add an icon to an edge

```text
[hotfix] --> @ship {edgeDash: dashed; edgeIcon: warning}
```

The icon sits on the label pill.
It does not sit in the middle of the line, so it cannot hide a node.

## Use a background texture

`media: background` paints the image behind the node text.
The image is clipped to the node shape.

Give the texture an empty alt when it is decoration.
Give it a short description when it carries meaning.

## Keep it safe

Image and icon URLs pass a scheme check.

- `http:`, `https:` and relative paths are allowed.
- `data:image/*` is allowed for common image types.
- `javascript:`, `vbscript:` and other schemes are dropped with `W_BAD_URL`.

The renderer inserts URLs into SVG attributes.
It never inserts HTML from a URL.

## Export

SVG export keeps text, shapes and local images.
Remote images stay remote URLs.
A viewer without network access shows a gap.

PNG export draws the SVG onto a canvas.
A remote image without CORS headers can block the export.
Use a local image or a CORS-enabled host for PNG.
