# Media

Nodes can carry an image, an icon, a background texture and an alt text. Edges can carry
an icon on their label. There is no upload: the tree stores URLs and tokens.

## Node images

```
Attach the release note @docs {image: "./banner.svg"; imageWidth: 96; imageHeight: 32; media: top; alt: "Release banner"}
```

| Field | Meaning |
| --- | --- |
| `image` | URL. `http(s)`, `data:image/*` and relative paths are allowed |
| `imageWidth` / `imageHeight` | Reserved space in pixels |
| `media` | `left`, `top` or `background` |
| `alt` | Alt text; required for a meaningful image |
| `icon` | A built-in token (`person`, `warning`, `dice`, …) or a safe URL |

Space is reserved from the declared size, so an image never pushes text after the first
paint. A node with a declared size and a slow image keeps its box; a broken image shows a
placeholder frame in the editor and a warning.

## Icons

```ts
new GameTree(host, {
  text: "Roll the dice {icon: dice}",
});
```

The icon set is small on purpose: `person`, `question`, `warning`, `info`, `check`,
`cross`, `arrow`, `start`, `end`. A preset can add tokens with `icons`:

```ts
const preset: Preset = {
  id: "flow",
  icons: { ship: ["M4 12 L20 4 L14 20 L11 13 Z"] },
};
```

The value is one or more SVG path strings in a 24×24 box.

## Edge icons

```
[hotfix] --> @ship {edgeDash: dashed; edgeIcon: warning}
```

The icon sits on the label pill, not at the middle of the line, so it never hides a node.
An edge icon accepts the same token or URL forms.

## Background textures

`media: background` paints the image behind the node text and clips it to the node shape.
The image is decorative; give it an empty alt or a short description when the texture
carries meaning.

## Safety

Image and icon URLs go through a scheme check. `javascript:`, `vbscript:` and raw SVG data
are rejected with a diagnostic. The renderer never inserts HTML from a URL.

## Export caveat

SVG export embeds the vector content, not remote images. PNG export draws the SVG onto a
canvas; a remote image without CORS headers taints the canvas and the export fails with a
readable error. Use a local image or a CORS-enabled host when you need PNG.
