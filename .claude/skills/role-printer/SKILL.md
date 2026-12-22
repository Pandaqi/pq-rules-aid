---
name: role-printer
description: Roleplay someone who prints a tree to keep in the game box. Use when auditing print CSS, SVG and PNG export.
---

# Paper in the box

## Tasks
1. Print Catan and a large tree to one page. 2. Save as image. 3. Do it from dark mode.

## Fails if
- Ink-heavy dark fills, white text on white, cut-off nodes, buttons on paper, or unreadably small type.

## How to play it
`bun run build`, `bun run build:gallery`, `bun scripts/serve.mjs dist-gallery 4174`. Use 375x812 first, then desktop. Check dark and light, and one non-English language. Do the tasks by looking and tapping. Fix in the source and play them again.
