# pq-game-buddy

[pq-game-buddy](https://buddy.pandaqi.com/) is Pandaqi's game-night companion.
It holds timers, dice, scorepads and 86 game templates.
A template can connect a pq-rules-aid tree.
The session then gets a **Turn guide** button that opens the tree in a full-screen overlay.

Game Buddy lists this package in its `dependencies`. In the pq-game-buddy repository, run:

```sh
bun install
```

## What the player sees

- A template with a tree shows a **Turn guide** button in the session header.
- A template without a tree shows no button, and nothing else changes.
- The tree loads only when the button is pressed.
- The guide fills the screen, follows the Game Buddy theme, and has a **Close** button (Escape also works) that returns to the session.
- Walk mode starts ready to use: one choice at a time, with Back, Continue and Exit walk.
- The guide follows the Game Buddy language. The interface is translated in all 14 languages.
- Bundled trees have text in all 14 interface languages.
- The guide loads only the tree file for the active language.
- The toolbar includes a Voice button when the browser has speech support. The guide reads each step and its choices aloud.

## Add a tree to a template

Add a `[tree]` section to a `.gamebuddy` template:

```text
[game]
name: Catan
...

[tree]
src: catan-turn
```

`src` takes one of these values:

| Value | Where the tree comes from |
| --- | --- |
| `catan-turn` | A bundled tree. A bundled id wins over a local file with the same name. |
| `https://example.com/my.ruletree` or `trees/my.ruletree` | A URL or path. The guide fetches it and picks language variants such as `my.de.ruletree`. |
| `my-tree.ruletree` | A local `.ruletree` file. The player imports it in Game Buddy and the browser stores it. |

For a short tree, write the outline in the template:

```text
[tree]
text: |
  What do you want to do? @turn
    Roll the dice
    Take one action @act
      Trade
      Build
```

`text` uses the normal [tree syntax](/guide/syntax). Add `format: headings` to use Markdown headings instead of the default outline.
When a template has both `src` and `text`, `text` wins.
An empty `[tree]` section gives a template error.
An unknown key gives a warning.
The parser removes the block's own two-space indent and keeps the rest, so two more spaces per level make a child.

## Author a tree

1. Write a `.ruletree` file with the [editor](/guide/editor) or a text editor.
2. Import the file in Game Buddy to try it with the template right away.
3. To bundle it for every player, put `<id>.ruletree` (and optional `<id>.<lang>.ruletree` files) in this package under `templates/`.
4. Run `bun run gen` in Game Buddy. It reads the package templates and stylesheet and writes the generated tree index.

The bundled id is the tree file name without `.ruletree` or `.ruletree.md`.
Bundled templates use `<template-id>-turn`, or `-round`, `-hand`, `-run`, `-mission` or `-level`.

## Build Game Buddy without rules-aid

Game Buddy has an optional build flag:

```sh
bun run build:without-rules-aid
```

That build leaves out the guide button, the overlay, the library chunks and all bundled tree texts.
The normal build (`bun run build`) includes them.

Check the output with the scanner in this package:

```sh
bun run check:without-rules-aid <build-dir>
```

- It scans every file in the folder.
- It fails on a tree chunk file name.
- It fails on library strings such as `pq-rules-aid`, `PQ_RULES_AID`, `data-rules-aid`, `pq-node` and `pq-tree`.
- It fails on bundled tree text and on the `TurnGuide` component name.
- It allows Game Buddy's own `.ruletree` file import code, which stays in that build.
- It exits with code 0 when the build is clean.
- Run it in the Game Buddy CI after `build:without-rules-aid`.

## How Game Buddy mounts a tree

- `src/core/tree/engine.ts` calls the public API: `new RulesAid(host, options)` and `loadMessages(code)`.
- It injects the package stylesheet once as `<style id="pq-rules-aid-style">`.
- It maps the Game Buddy tokens onto the `--pq-tree-*` tokens and mounts with `mode: "walk"`, `settings: false`, `toolbar: true`, `theme: "neutral"`, `height: "100%"` and `persist: false`.
- `texts` carries the bundled tree files for the active language, so bundled guides work offline.
- `src/ui/TurnGuide.svelte` is the full-screen overlay. It moves focus inside, closes on Escape or the Close button, and destroys the diagram on close.

## CSS floor and voice

- The overlay injects the package stylesheet once as `<style id="pq-rules-aid-style">`.
- The package stylesheet uses no `color-mix()`, no `@container` and no `container-type`.
- This keeps the guide inside Game Buddy's Tier A CSS floor.
- `tests/unit/core/css-floor.test.ts` enforces the rule for theme and site CSS.
- Voice callouts use the browser Web Speech API and stay off by default.
- The Voice button appears only when the browser provides speech synthesis.
