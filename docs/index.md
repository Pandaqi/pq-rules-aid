# PQ Rules Aid

Write a game's turn as a short text file.
Get a clear tree you can read, print, walk and edit in the page.

The core is a general diagram engine.
You can also draw an org chart, a process flow or a lore map.

[Read the quickstart](/guide/getting-started) · [Open the gallery](https://rulesaid.pandaqi.com)

## Put a tree on a page

Install the package:

```sh
bun add @pandaqi/pq-rules-aid
```

Add a container and mount the tree:

```html
<div id="tree" style="height: 560px"></div>
```

```ts
import { RulesAid } from "@pandaqi/pq-rules-aid"
import "@pandaqi/pq-rules-aid/style.css"

new RulesAid(document.querySelector("#tree")!, {
  text: `What do you want to do? @turn
  Roll the dice
  Take one action @act`,
})
```

The tree fills the container.
It reacts when the container changes size.

The [quickstart](/guide/getting-started) also shows the `<pq-rules-aid>` element and the code-plus-language script setup.

## Write a tree

- Indentation makes children.
- `@id` names a step.
- `[yes]` labels a choice.
- `-->` jumps to another step.

```text
What do you want to do? @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @act
      [no] Produce resources --> @act
  Take one action @act
```

Markdown headings work too.
Both forms make the same graph.

```markdown
# turn: What do you want to do?
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @act
```

- Use `.ruletree` for the outline form.
- Use `.ruletree.md` for the heading form.
- Set `format: headings` in the front matter when the file has another extension.

The [syntax guide](/guide/syntax) covers every rule.

## Why a tree

A rulebook explains everything at once.
A turn happens one step at a time.

A tree gives the table one clear path:

- **Read one turn.** Start at the top and follow the branch that matches what happened.
- **Print one page.** Keep the sheet next to the board and put the phones away.
- **Fix and share it.** Every tree is a plain text file. Change a rule or share your version.

## What you get

- Read mode with hover, a detail card and an outline list.
- Walk mode with one choice at a time and keyboard support.
- A short view that keeps the first choices and tags the rest.
- Short loopback stubs instead of long arrows across the tree.
- One-page print, SVG export and PNG export.
- Edit mode with drag, resize, inline text, undo, drafts and share links.
- Friendly `pandaqi`, `playful` and `neutral` themes, custom themes in CSS, and dark mode.
- Fourteen interface languages (matching pq-game-buddy), plus one tree file per language.
- A generic core for diagrams that are not ruletrees.

## Start here

- [Quickstart](/guide/getting-started): a tree on your page in a few minutes.
- [Write a tree](/guide/syntax): every syntax rule with short examples.
- [Print and export](/guide/print): a usable sheet for the table.
- [Walk mode](/guide/walk): play one path at a time.
- [Edit in the page](/guide/editor): change a tree without a code editor.
- [Languages](/guide/i18n): one tree file per language.
- [pq-game-buddy](/guide/game-buddy): show a tree as a full-screen turn guide in a game session.

## For developers

- [API reference](/reference/api): every option, method and event.
- [Generic diagrams](/guide/core): use the engine without the game parser.
- [pq-game-buddy](/guide/game-buddy): bundle a tree with a Game Buddy template.
- [pq-rulebook and pandaqi.com](/guide/pandaqi): connect a tree to a rulebook.
- [Themes](/guide/themes): write your own theme with CSS tokens.
