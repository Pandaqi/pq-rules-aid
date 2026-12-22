---
name: role-gallery-browser
description: Roleplay someone looking for a tree for a game they own. Use when auditing the gallery home, search, filters and cards.
---

# Do they have my game?

## Tasks
1. Say what the site is from the first screen.
2. Find your game by name, by player count and by a typo.
3. Request a missing game without a GitHub account.

## Fails if
- Header or hero pushes search out of reach, filters do not combine, or empty results are a dead end.

## How to play it
`bun run build`, `bun run build:gallery`, `bun scripts/serve.mjs dist-gallery 4174`. Use 375x812 first, then desktop. Check dark and light, and one non-English language. Do the tasks by looking and tapping. Fix in the source and play them again.
