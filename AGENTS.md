# AGENTS.md

Working rules for **pq-rules-aid** (also named pq-gametrees): a rule-tree library, gallery and documentation site.

## Sibling project

- `../pq-game-buddy` is a sibling folder. It holds the latest version of the Game Buddy framework.
- Game Buddy uses this package as `@pandaqi/pq-rules-aid` for its optional turn guide.
- You may read, modify, build and test `../pq-game-buddy` to verify or fix the connection between the two projects.
- To verify the connection, build this package and use its local build in Game Buddy. Do not test only against the older npm copy.
- Do not leave local path links in either `package.json`. Keep Game Buddy's dependency on the published package.

## Start here

- `README.md`: intro, quickstart and links.
- `CONTRIBUTING.md`: layout, size rule and checks.
- `docs/index.md`: full guide and live tree example.
- `docs/guide/game-buddy.md`: how Game Buddy mounts a tree.
- `ROADMAP.md`: plan. Do not read or edit the protected `## Personal To-Do` section.

## Commands

```bash
bun run typecheck
bun run test
bun run build
bun run build:gallery
bun run docs:build
bun run check:size
bun run check:without-rules-aid <build-dir>
```

## Rules

- A code file has at most 500 lines. A folder has at most 12 entries. `bun run check:size` enforces both.
- The injected library CSS must not use `color-mix()`, `@container` or `container-type`. `tests/unit/core/css-floor.test.ts` enforces this.
- Markdown docs and the README use short sentences, no semicolons and no em dashes.
- The gallery works as a static site. Feedback uses `mailto:`, the clipboard and a prefilled GitHub issue URL. It has no server and sends no email itself.
- The gallery can be built with limited tree languages with `GALLERY_LANGS=en,nl`. English is always included.
- `bun run check:without-rules-aid <build-dir>` scans a Game Buddy build made with `--without-rules-aid`. It must contain no tree chunks or library strings.
