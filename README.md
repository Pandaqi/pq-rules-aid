# pq-rules-aid

**Display a game's rules, turn, or round as a clear decision tree!** 

The best way to teach or learn a game. Print the tree for your game, or show it on your phone, and you can immediately start playing. New players, uncertain players, distracted players, all of them can simply _follow the decision tree_ to take a sensible turn.

- **Write plain text.** One of two syntaxes, whichever you prefer.
- **Get a simple, clean diagram** you can read, print, walk, edit and hear read aloud.
- Or visit the [Gallery](https://rulesaid.pandaqi.com) that already contains trees that help you **quickly teach or play 100 popular board games**.

![The Rules Aid gallery with game covers](docs/public/gallery-home.png)

## Files and commands

A tree is a `.ruletree` file. `.rulesaid` is a second name for the same thing.

```
pq-rules-aid new turn
pq-rules-aid check turn.ruletree
pq-rules-aid preview turn.ruletree
pq-rules-aid export turn.ruletree
```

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
| [Templates](templates/) | The 102 game trees and their language files. The `templates/` folder stays in this repository for the gallery and is not part of the npm package. |
| [Contributing](CONTRIBUTING.md) | Code layout, size rules and checks. |
| [Roadmap](ROADMAP.md) | Planned work and release status. |
| [npm package](https://www.npmjs.com/package/@pandaqi/pq-rules-aid) | Package page and versions. |

## Two Builds

To build the framework itself, use `bun run build`. It builds its output to `dist`. This is what other frameworks of mine (such as `pq-rulebook`) actually add as a dependency.

`@pandaqi/pq-rules-aid/rulebook-en-nl` is the rulebook entry with only the English and Dutch interface tables. Use it on a site that serves only those two languages, so the other language chunks are never built or shipped.

To build the Gallery (a "static website" with all the trees to host, use, and interact with), use `bun run build:gallery`. It builds its output to `dist-gallery`. This is what I actually host on `rulesaid.pandaqi.com` for others to browse and use!

## Feedback

- Use the **Feedback** button in the gallery. It works without a GitHub account.
- Or open an issue on [GitHub](https://github.com/Pandaqi/pq-rules-aid/issues).

## License

Made by [Pandaqi](https://pandaqi.com). 

Free and open source under MIT. See [LICENSE.md](LICENSE.md).
