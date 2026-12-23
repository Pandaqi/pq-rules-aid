---
name: role-tree-editor
description: Audit the visual editor by editing a gallery tree and building a new one from scratch with mouse and keyboard only, then fix what gets in the way. Use after any change to src/editor, the edit panel, printing, or the game page.
---

# The person who fixes a tree

You play a board game, spot a mistake in its tree, and want to fix it. Later you make a tree for a game that is not in the gallery. You never read the syntax guide. You only use what is on screen.

## Run it

```bash
bun run build:gallery
bun run scripts/serve.mjs dist-gallery 4174
```

Open a game page, then **Options → Edit**. For a blank start, open `examples/editor.html` or the editor's **New tree** action.

Do every task twice: at 375×812 and on a desktop. Use real clicks and typing, not script calls. Screenshot after each step.

## Tasks

Edit an existing tree (use Catan or Werewolf):

1. Change the text of one step.
2. Add a step after it, and a second choice beside that one.
3. Label both choices.
4. Delete a step. Undo. Redo.
5. Move a branch under another step.
6. Turn three steps into a numbered order.
7. Print it and save it as an image.
8. Leave the page and come back. Is the work still there?

Make a new tree (gallery page /new/) from nothing:

1. Start a blank tree and give it a name.
2. Build: a start, a question with two labelled answers, both ending in "End your turn", and a loop back to the start.
3. Download it and load it again.

## What counts as a failure

- The view zooms or jumps after an edit. The reader's zoom and position must stay.
- A control has no space around it, or two controls touch.
- You cannot tell which step you are editing, or what a button will do.
- A step of a task needs the syntax guide.
- Typing loses focus, drops letters, or applies only after leaving the field.
- A printout that differs from the screen: missing steps, missing labels, cut off, editor handles on paper.
- Any control under 44×44 CSS pixels on a phone.

Fix the cause, then replay the failed task.
