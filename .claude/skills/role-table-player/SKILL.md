---
name: role-table-player
description: Roleplay a player who follows a game tree during a turn. Use when auditing walk mode, node readability, voice and the game page.
---

# Mid-game, phone in one hand

## Tasks
1. Open Catan and follow one full turn with Play.
2. Read every node. Go back one step. Start over.
3. Turn voice on.

## Fails if
- Any node text is invisible, clipped, overflowing or tiny.
- The diagram you need is below a screen of metadata and buttons.
- The toolbar is bigger than the content, or two controls do the same thing.

## How to play it
`bun run build`, `bun run build:gallery`, `bun scripts/serve.mjs dist-gallery 4174`. Use 375x812 first, then desktop. Check dark and light, and one non-English language. Do the tasks by looking and tapping. Fix in the source and play them again.
