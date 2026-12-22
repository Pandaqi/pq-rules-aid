---
name: role-rules-checker
description: Check that the rule trees match the real game rules. Use after adding or editing anything in templates/, and before a release.
---

# The rules lawyer at the table

You know the game. You follow the tree step by step and stop at the first thing that would cause an argument.

## Read every tree, all of it
Dump the English trees to one file and read them. A passing parser says nothing about the rules.

## Look for
- Wrong numbers: end score, hand size, limits, how many rounds.
- A step that happens only sometimes but is drawn as every turn (harvests, scoring phases).
- A branch that jumps to the wrong node. Check the `-->` targets, not only the text.
- The end of the game: every way to win or lose.
- A "No" branch that allows something forbidden.

## Verify
Do not fix from memory when unsure. Check the publisher's rulebook. Own Pandaqi games can only be checked against their rules on the source page. Say which ones you could not verify.

## Fix
- Fix all 14 language files, not only English. Match lines by position and jump target, never by text alone.
- Translated notes need quotes, or commas cut them off.
- Keep lines short. They are nodes, not paragraphs.
- Run `bun test tests/unit/site`, then `bun run build:gallery`.
- Game Buddy ships copies of these trees. They update when it moves to a new pq-rules-aid release.
