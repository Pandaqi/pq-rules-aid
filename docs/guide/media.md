# Images and icons

A node can carry an image, an icon or a background texture. An edge can carry a small icon next to its label.

The tree stores URLs and icon names. There is no upload.

## Add an image to a node

```text
Attach the release note @docs {image: "./banner.svg"}
```

Add the other keys to the same block. Separate attribute pairs with a semicolon.

| Field | Meaning |
| --- | --- |
| `image` | Image URL |
| `imageAlt` | Alt text. Leave it empty for decoration |
| `media` | `left`, `top` or `background`. Default `left` |
| `imageWidth`, `imageHeight` | Reserved space in pixels. Clamped to 8–1024 |
| `icon` | A built-in icon name or an absolute image URL |

- Give the size when you can. The layout reserves the space, so the text does not move when the image loads.
- The image fills its box and is cropped to fit.
- The default box is 96 × 48 for `top`, 64 × 64 for a left image and 24 × 24 for a left icon.

A broken image keeps its reserved space.
In read mode the space stays empty.
The editor draws a dashed placeholder.
That helps you find the node and fix the URL.

## Add an icon

```text
Roll the dice {icon: arrow}
```

Built-in icons:

- `start`
- `end`
- `person`
- `question`
- `warning`
- `info`
- `check`
- `cross`
- `arrow`

An icon name must start with a lowercase letter.
It can contain lowercase letters, digits and hyphens.
An unknown name draws nothing.

For a ruletree, use a built-in name or an absolute image URL:

```text
Ship the order {icon: "https://example.com/icons/ship.svg"}
```

A relative path is not accepted for `icon`.
Use `image` for a relative file.
Use a custom icon set for a ruletree that needs its own icons.

## Add an edge icon

```text
[hotfix] --> @ship {edgeIcon: warning}
```

Combine this key with other edge keys in one block. Separate attribute pairs with a semicolon.

The icon sits on the label pill, not in the middle of the line. It cannot hide a node.

## Use a custom icon set

A custom icon set belongs to a preset. A `RulesAid` uses the game preset, so use the generic `Diagram` when you need one.

```ts
import { Diagram } from "@pandaqi/pq-rules-aid/core"
import type { Preset } from "@pandaqi/pq-rules-aid/core"

const flowPreset: Preset = {
  id: "flow",
  icons: {
    ship: ["M4 12 L20 4 L14 20 L11 13 Z"],
  },
}

// doc is any GraphDoc.
new Diagram(host, { doc, preset: flowPreset })
```

- Each value is one SVG path or a list of paths.
- Paths use a 24 × 24 grid.
- The icons use the theme ink colour.

Read [Generic diagrams](/guide/core) for the rest of the preset.

## Use a background texture

`media: background` paints the image behind the node text. The image is clipped to the node shape and covered by a tint.

```text
Final scoring @score {media: background}
```

Also set `image` to the texture URL. Add `imageAlt` when the texture has meaning. Separate attribute pairs with a semicolon.

- The background image is hidden when the page prints.
- Use an empty `imageAlt` for pure decoration.
- Alt text still becomes part of the node's accessible name.

## Keep it safe

Image and icon URLs pass a scheme check before they reach the SVG.

Allowed for `image`:

- `http:` and `https:` URLs.
- Relative paths such as `./banner.svg`, `../img/banner.png` and `/assets/banner.png`.
- `data:image/` URLs for PNG, JPEG, GIF, WebP, AVIF and SVG.

Allowed for `icon`:

- A built-in icon name.
- An absolute `http:`, `https:` or `data:image/` URL.

A relative path works for `image`, not for `icon`.

Dropped:

- `javascript:`, `vbscript:` and every other scheme.

A dropped URL produces the `W_BAD_URL` warning. The URL is inserted as an SVG attribute, never as HTML.

## Export and print

SVG export keeps text, shapes and image URLs. A remote image stays a remote URL, so a viewer without network access shows a gap.

PNG export draws the SVG onto a canvas.
A remote image without CORS headers can block the canvas.
Then the export shows an error.
Use a local image, a `data:` image or a host that sends `Access-Control-Allow-Origin`.

Print keeps node images and icons. It hides background textures and the tint over them.
