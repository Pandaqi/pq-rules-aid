# pq-rules-aid

Turn a game's rules or turn into a clear decision tree.
Write plain text. Get a diagram you can read, print, walk, edit and hear read aloud.
Made by [Pandaqi](https://pandaqi.com). Free and open source under MIT.

![The Rules Aid gallery with game covers](docs/public/gallery-home.png)

## Quickstart

Install the package:

```sh
bun add @pandaqi/pq-rules-aid
```

With npm:

```sh
npm install @pandaqi/pq-rules-aid
```

Add a container with a height:

```html
<div id="tree" style="height: 560px"></div>
```

Mount the tree:

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"
import "@pandaqi/pq-rules-aid/style.css"

const tree = new RulesAid(document.querySelector("#tree")!, {
  text: `What do you want to do? @turn
  Roll the dice
  Take one action @act`,
})
```

The tree fills its container and follows its size.
That is the whole setup.

## Explore and learn

| Where | What it gives you |
| --- | --- |
| [Gallery](https://rulesaid.pandaqi.com) | 102 printable game trees in 14 languages. Search, filter, print and share. |
| [Docs](https://pandaqi.github.io/pq-rules-aid/) | Quickstart, syntax, layout, themes, languages, voice and API. |
| [Quickstart](https://pandaqi.github.io/pq-rules-aid/guide/getting-started) | Every way to mount a tree: package, element and script tag. |
| [Write a tree](https://pandaqi.github.io/pq-rules-aid/guide/syntax) | The full tree syntax with short examples. |
| [Languages](https://pandaqi.github.io/pq-rules-aid/guide/i18n) | Lazy interface tables and one tree file per language. |
| [Walk mode and voice](https://pandaqi.github.io/pq-rules-aid/guide/walk) | One choice at a time, keyboard use and spoken callouts. |
| [Themes](https://pandaqi.github.io/pq-rules-aid/guide/themes) | Built-in themes and CSS tokens. |
| [Layout](https://pandaqi.github.io/pq-rules-aid/guide/layout) | Directions, spacing, short view and loopbacks. |
| [Edit in the page](https://pandaqi.github.io/pq-rules-aid/guide/editor) | Drag, resize, inline text, undo, drafts and share links. |
| [Images and icons](https://pandaqi.github.io/pq-rules-aid/guide/media) | Add images, banners and icon tokens to a step. |
| [Print and export](https://pandaqi.github.io/pq-rules-aid/guide/print) | One-page print, SVG and PNG export. |
| [Generic diagrams](https://pandaqi.github.io/pq-rules-aid/guide/core) | Use the engine for org charts, process flows and lore maps. |
| [API reference](https://pandaqi.github.io/pq-rules-aid/reference/api) | Every entry point, option, method and event. |
| [pq-game-buddy](https://pandaqi.github.io/pq-rules-aid/guide/game-buddy) | Turn guide overlay, template format and the `--without-rules-aid` check. |
| [pq-rulebook](https://pandaqi.github.io/pq-rules-aid/guide/pandaqi) | Connect trees to Pandaqi rulebook sections. |
| [Rulebook library](https://pandaqi.github.io/pq-rules-aid/guide/rulebook) | Use the pq-rulebook adapter on any page. |
| [Templates](templates/) | The 102 game trees and their language files. |
| [Contributing](CONTRIBUTING.md) | Code layout, size rules and checks. |
| [Roadmap](ROADMAP.md) | Planned work and release status. |
| [npm package](https://www.npmjs.com/package/@pandaqi/pq-rules-aid) | Package page and versions. |

## Feedback

- Use the **Feedback** button in the gallery. It works without a GitHub account.
- Or open an issue on [GitHub](https://github.com/Pandaqi/pq-rules-aid/issues).

## License

MIT. See [LICENSE.md](LICENSE.md).
