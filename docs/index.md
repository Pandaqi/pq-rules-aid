# PQ Gametrees

Write a game's turn as a short text file.
Get a clean tree you can read, print, walk and edit in the page.

This works for board game rules, but the core is a general diagram engine.
You can also draw an org chart, a process flow or a lore map.

[Read the quickstart](/guide/getting-started) · [Open the gallery](https://gametrees.pandaqi.com)

## Start with a file

Create a file called `turn.gametree`:

```text
What do you want to do? @turn
  Roll the dice
    Rolled a 7? @seven
      [yes] Move the robber --> @action
      [no] Produce resources --> @action
  Take one action @action
    End your turn
      [Next player] --> @turn
```

- Indentation makes children.
- `@id` names a step.
- `[yes]` labels a choice.
- `-->` jumps to another step.

You can also write Markdown headings.
Both forms make the same graph.

```markdown
# turn: What do you want to do?
## Roll the dice
### seven: Rolled a 7?
#### [yes] Move the robber --> @action
```

## Put it on a page

```ts
import { GameTree } from "@pandaqi/pq-gametrees"
import "@pandaqi/pq-gametrees/style.css"

const tree = new GameTree(document.querySelector("#tree")!, {
  src: "/trees/turn.gametree",
})
```

That is the whole setup.
The tree fills its container and reacts to size changes.

## What you get

- Read mode with hover, a detail card and an outline list.
- Walk mode with one choice at a time and keyboard support.
- A short view that keeps the first choices and tags the rest.
- Short loopback stubs instead of long arrows across the tree.
- One-page print, SVG and PNG export.
- Edit mode with drag, resize, inline text, undo, drafts and share links.
- Friendly Pandaqi and neutral themes, custom themes in CSS, and light or dark tokens.
- Seven interface languages (English, Dutch, German, French, Spanish, Italian, Portuguese), plus one tree file per language.
- A generic core for diagrams that are not game trees.

## Where to go next

- [Quickstart](/guide/getting-started): a tree on your page in a few minutes.
- [Write a tree](/guide/syntax): every syntax rule with short examples.
- [pq-rulebook and pandaqi.com](/guide/pandaqi): connect a tree to a rulebook.
- [API reference](/reference/api): every option, method and event.
