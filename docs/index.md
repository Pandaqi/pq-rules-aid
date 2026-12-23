# PQ Rules Aid

Turn a game's rules or a connected process into a clear decision tree.
Write plain text. Get a tree you can read, print, walk, edit and hear read aloud.

The core is a general diagram engine.
You can also draw an org chart, a process flow or a lore map.

[Read the quickstart](/guide/getting-started) · [Open the gallery](https://rulesaid.pandaqi.com)

![Rules Aid gallery home](/gallery-home.png)

## Try a live tree

<LiveTree tree="wingspan-turn" height="500px" />

This is the real Wingspan turn tree from the gallery.
Click a step to see its details. Press **Play** to walk one turn. Use the language menu to try the interface in another language.
Open **Display** to test themes, direction and the short view.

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

The tree fills the container and follows its size.

The [quickstart](/guide/getting-started) shows the `<pq-rules-aid>` element, the data attribute and the script-tag setup.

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
- Optional voice callouts through the Web Speech API. Read the current step, its note and the choices aloud.
- A short, medium and full view for large trees. A cut step shows how many steps follow it.
- Short loopback stubs instead of long arrows across the tree.
- One-page print, SVG export and PNG export.
- Edit mode with drag, resize, inline text, undo, drafts and share links.
- Built-in `pandaqi`, `playful` and `neutral` themes, custom themes in CSS, and dark mode.
- Fourteen interface languages.
- A tree file for every language for all 102 gallery trees.
- Real game covers in the gallery and on game pages, with a tree banner fallback.
- A generic core for diagrams that are not ruletrees.

![Game page with a remote cover and the live turn tree](/game-page.png)

## Feedback without GitHub

The gallery has a **Feedback** button on every page.
Readers can report a wrong rule, a mistranslation or a game request without a GitHub account.
The dialog opens an email to the author, copies the message or opens a GitHub issue.

![Feedback dialog in the gallery](/feedback.png)

## Start here

- [Quickstart](/guide/getting-started): a tree on your page in a few minutes, with a live example.
- [Write a tree](/guide/syntax): every syntax rule with short examples.
- [Print and export](/guide/print): a usable sheet for the table.
- [Walk mode and voice](/guide/walk): play one path at a time and turn on spoken callouts.
- [Edit in the page](/guide/editor): change a tree without a code editor.
- [Languages](/guide/i18n): lazy language chunks and one tree file per language.
- [pq-game-buddy](/guide/game-buddy): show a tree as a full-screen turn guide in a game session.

## For developers

- [API reference](/reference/api): every option, method and event.
- [Generic diagrams](/guide/core): use the engine without the game parser.
- [pq-game-buddy](/guide/game-buddy): bundle a tree with a Game Buddy template.
- [pq-rulebook and pandaqi.com](/guide/pandaqi): connect a tree to a rulebook.
- [Themes](/guide/themes): write your own theme with CSS tokens.
