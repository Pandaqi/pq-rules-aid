# M7 — Gallery and templates

> **Status:** done locally. The build makes 104 pages. The Cloudflare deploy and the custom domain are manual.

**Goal:** a public gallery at `gametrees.pandaqi.com` where someone picks their game, sees a clear tree, prints it, and plays tonight — in the same visual language as the rest of Pandaqi.

**Time:** about two days. Most of that is writing good templates, not code. **Depends on:** [M3](03-renderer.md), [M5](05-integration.md), [M6](06-editor.md). **Unlocks:** [M8](08-generality.md).

Part of the [roadmap](../../ROADMAP.md).

## Island

The gallery is a separate static build. Nothing in `src/` imports it, and it imports only the
library's public entries plus the parser for build-time validation. If the gallery is deleted, the
package still works. Keep it that way.

No Vite, no framework, no extra dependency. Use `Bun.build`, template literals, and one CSS file.

## Site

```
/                     Hero, search, filters, grid of games
/<slug>/              One game: tree, Play, Print, Edit, Download, source, official rules
/404.html             Friendly "Tree not found" with a link back
/sitemap.xml          All pages
/robots.txt           Allow all; point at the sitemap
/app.js               App bundle (core + gallery UI); lazy editor chunks
/style.css            The whole site
/trees/<slug>.gametree  Downloadable source (or .gametree.md)
```

Design: use the **Pandaqi design language**, not a custom palette. The gallery's `site/tokens.css`
copies the core `--pq-*` tokens from
`pandaqi-studio/themes/pandaqi-woodland/assets/sass/_tokens.scss` (page, surface, text, primary,
honey/fern/sky accents, Raleway/Dosis/Elsie, radii, shadows, spacing). Put a comment at the top
pointing at that file so the values do not drift silently. The tree itself uses
`data-theme="pandaqi"`; the gallery shell uses the same tokens. No gradients, no game cover images,
no glassmorphism. The tree is the visual.

Dark mode: the site uses the same `data-display-mode="dark"` attributes and a small toggle; the
Pandaqi tokens flip, and the tree follows. Do not build a second tree theme for the gallery.

### Home

- Wordmark, nav (Gallery, Syntax, Docs, GitHub), skip link.
- Hero: a short pitch, two buttons (Browse the trees, Make your own), and a live mini tree beside
  it (the Catan template, read-only, no toolbar). The tree is the product shot.
- Filter bar: text search, players (Any / 2 / 3 / 4 / 5+), time (Any / under 30 / 30–60 / 60+),
  complexity (Any / light / medium / heavy), a result count, and Clear.
- Cards: title, players, time, complexity, a small lazy-rendered tree preview, and "View tree".
  The whole card is one link with one accessible name. Preview renders on IntersectionObserver so
  the first paint stays light.
- Empty state: "No trees match. Clear the filters."
- Footer: links, MIT, and one line: "These trees are original summaries, not official rules. Check
  the official rulebook." No long copyright essay.

Sync the filter state to the URL (`?q=`, `?players=`, `?time=`, `?complexity=`) with
`history.replaceState`, so a filtered view can be shared. Read it on load.

### Game page

- Breadcrumb, `<h1>`, meta row (players, time, complexity, syntax format).
- One short line that says the tree covers one turn.
- Buttons: Play, Print, Edit, Download .gametree / .gametree.md. Play calls `tree.play()`; Print
  calls the M3 print path; Edit lazy-loads the editor entry and switches in place; Download serves
  the template.
- The tree at a comfortable height (about 70vh) in `read` mode.
- `<details>` "View the tree source" with a `<pre>`, Copy and a download link. This is how people
  learn the syntax and fix mistakes. Show the format badge and, for a heading tree, a one-line note
  that it uses Markdown headings.
- "Rules source" link (`source` metadata) and "Not official rules" note.
- Previous / next game from the manifest.
- Print: only the title, players, the tree, the page URL and the note. One page. Landscape for
  `direction: right` or `left`.

### `noscript`

Show the title, the metadata, a link to the source file and a one-line message that JavaScript draws
the tree. Do not hide the content behind an empty div.

## Template format

Each file is a normal tree file with gallery metadata in the front matter. Both formats are
first-class:

```gametree
---
title: Catan — One Turn
slug: catan
format: outline
players: 3-4
time: 60-90
complexity: medium
tags: trade, dice, build
source: https://www.catan.com/board-games
---

Your turn begins @turn
  ...
```

```gametree.md
---
title: Ticket to Ride — One Turn
slug: ticket-to-ride
format: headings
players: 2-5
time: 30-60
complexity: light
tags: set-collection, trains
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Take your turn
## Choose one action
...
```

Required: `title`, `players`, `time`, `complexity`, `tags`, `source`. `slug` and `format` are
optional; `format` is inferred from the extension, and a front-matter value wins. The build accepts
both `.gametree` and `.gametree.md` under `templates/`.

| Field | Format | Validation |
| --- | --- | --- |
| `title` | Game name plus what the tree covers | 3–60 chars |
| `slug` | lowercase, `a-z0-9-` | unique; default from title |
| `format` | `outline` or `headings` | matches the parser; extension is the fallback |
| `players` | `2`, `1-4`, `3-6` | number or number–number |
| `time` | `30`, `30-60` (minutes) | number or number–number |
| `complexity` | `light`, `medium`, `heavy` | one of the three |
| `tags` | comma-separated | at least one |
| `source` | rules source URL | starts with `https://` |

The gallery parses these as strings; the build validates and fails with the file name and field.
A unit test runs the same validation, so CI catches a broken template before the site build.

## Where the game list comes from

The table below is the launch shortlist, not the full catalogue. The full backlog is the **Game
Buddy** tool at <https://buddy.pandaqi.com>: 86 templates as of December 2026, including 20
Pandaqi games. Each template has a short original rules summary, a setup checklist, a source link
and players/time/tags. The machine-readable catalogue is
<https://buddy.pandaqi.com/templates.json>; the source is
<https://github.com/Pandaqi/pq-game-buddy>.

Use it in two ways:

- **Backlog:** add a tree for any game that has a Game Buddy template. The launch set is only the
  first slice.
- **Research start:** read the original summary and setup checklist to plan the tree. Then verify
  every step against the official rulebook. Do not copy the summary or rulebook text.

Do not fetch Game Buddy at gallery build time. Treat it as a one-time research source. Copy the
confirmed metadata (players, time, tags, source) into the template front matter. For a Pandaqi
game, the Game Buddy template and the interactive rulebook are the first two sources; the rulebook
is the authority.

The catalogue adds many games the launch list leaves out: Hanabi, Skull, Decrypto, Dixit,
Codenames, Just One, Cascadia, Spirit Island, Terraforming Mars, Gloomhaven, D&D 5e, The Crew and
more. Add them after launch; no code change is needed.

## The first templates

Write one full turn (or round) per game, 8–20 nodes. Use notes only for the exceptions that change
the decision; the tree is a guide, not the rulebook.

| Priority | Game | Format | Why it is in the set |
| --- | --- | --- | --- |
| 1 | Catan | outline | The default example everyone knows |
| 2 | Ticket to Ride | headings | Simple turn, proves the Markdown syntax |
| 3 | Carcassonne | outline | Placement and scoring decisions |
| 4 | Splendor | headings | Short engine turn |
| 5 | Azul | outline | Drafting decisions |
| 6 | 7 Wonders | outline | Simultaneous pick and pass |
| 7 | Love Letter | headings | Tiny, perfect for a one-page tree |
| 8 | Coup | outline | Challenge and action decisions |
| 9 | UNO | outline | Family audience |
| 10 | Pandemic | headings | Cooperative turn with several phases |
| 11 | Wingspan | outline | A heavier showcase |
| 12 | Dominion | outline | Buy phase choices |
| 13 | King of Tokyo | outline | Dice and re-roll choices |
| 14 | Sushi Go! | headings | Drafting for families |
| 15 | Forbidden Island | outline | Cooperative actions |
| +3 | Pandaqi games | mixed | Dogfood. Start with The Game of Dilemmas. |

Minimum launch set if time runs short: the first ten plus three Pandaqi games. At least three
templates use the heading syntax, so the gallery exercises both parsers. Add the rest from the
Game Buddy backlog after launch without changing the site.

The hand-drawn Wingspan image in the repo root is one old example, not a design target. Do not
copy its palette, fonts, node shapes or edge style. The gallery uses the `pandaqi` theme and the
library's normal settings.

### Template quality rules

- Write every tree from scratch after reading the rules. Do not paste rulebook text. Link the
  official rules. That is the whole copyright policy; spend no more time on it.
- Nodes are short: aim for 60 characters or less. Put the exception in the note.
- Label every decision edge with the word a player would say ("yes", "no", "7", "cannot pay").
  In both formats use the `[label]` prefix; in a heading, put it before the text. Use an inline `-->`
  only when the jump has no extra attributes.
- Every path ends at a real end or loops back. No dead ends that are not real ends.
- Every node is reachable from the start. The build treats unreachable nodes as an error.
- Use the `pandaqi` theme for the whole site. The tree component stays flexible; the gallery stays
  consistent.
- Use an image or icon only where it helps recognition (a die icon, a robber), never as decoration.
- Read it aloud once. If a sentence needs a second breath, split the node or move it to a note.

## Build

`scripts/build-gallery.mjs`:

1. Read every `templates/*.gametree` and `templates/*.gametree.md`.
2. Parse with `src/parser`, using the extension/front-matter format. Validate metadata and the graph
   (start, refs, reachability, decision outcomes, 4–60 nodes, heading depth if applicable). Collect
   all failures and print them at once.
3. Build a manifest: slug, title, format, players, time, complexity, tags, node count, source, file.
4. Render HTML with template literals. Escape every inserted string with one `escapeHTML` helper.
5. Embed each tree's text in its page:
   `<script type="text/plain" id="pq-tree-source">…</script>` (escape `</script>`), so the page
   works without a fetch. Copy the raw file to `/trees/<slug>.gametree` (or `.gametree.md`).
6. Copy the library stylesheet (`src/theme/style.css`) to `dist-gallery/tree.css`. Copy
   `site/tokens.css` and `site/style.css` and the static OG image. Link `tokens.css`, `tree.css`,
   then the site styles, so the tree inherits the Pandaqi tokens and print rules.
7. Bundle `site/app/main.ts` with `Bun.build` to `dist-gallery/app.js`, with `splitting: true`. It
   imports the core and the gallery UI; the editor is a dynamic `import("./editor")` loaded on the
   first Edit click. Copy the emitted chunks.
8. Write `index.html`, one page per slug, `404.html`, `sitemap.xml`, `robots.txt`, `manifest.json`.
9. Print a summary: pages, errors, bundle size, format counts.

`site/app/main.ts`:

- On the index: filter the manifest, render cards, lazy-mount previews.
- On a game page: read the embedded source, mount the tree with `theme="pandaqi"` and the manifest
  direction, wire Play/Print/Edit/Download, render the source block.
- Edit: `import("./editor")` at click time, then `enableEditing(tree, { storage: true })`. A "Done"
  button disables it. Editing is local only; the site says so.
- No analytics, no external requests except the official rules link and the fonts if the site uses
  local font files.

## Deploy

- Cloudflare Pages, connected to the repo.
  - Build command: `bun run build:gallery`.
  - Output: `dist-gallery`.
  - Set `BUN_VERSION` if the build image does not pick up `bun.lock`.
  - No functions, no server, no environment secrets.
- Custom domain `gametrees.pandaqi.com`, HTTPS on. Test the preview deployment first.
- Docs stay on GitHub Pages (M9). The gallery nav links there.
- Local preview: `bun run scripts/serve.mjs dist-gallery` on port 4174.

## Tests

- Unit: every template parses, has valid metadata, a valid start, no unknown refs, no unreachable
  nodes, at least one outcome per decision, 4–60 nodes, an `https` source, a unique slug, and a
  format that matches the extension/front matter.
- Build test: run the build in a temp folder; assert one page per template, `index.html`,
  `sitemap.xml`, `app.js`, `style.css`.
- Both formats appear in the manifest; a `.gametree.md` template renders the same classes as an
  outline template, and at least one heading template uses `[yes]`/`[no]` and an inline jump.
- HTML escaping: a fixture template with `<`, `&` and `"` in the title cannot break the page.
- Playwright: search narrows the grid; the players filter works; a card opens its page; Play walks
  one step; Print adds the print class; the source block is present; Edit opens the panel and Done
  closes it.
- axe on the index and one game page: no serious or critical issues.
- No console errors and no failed requests for our own assets. The official rules link is external
  and only visited on click.
- Mobile: 360 px wide, the grid is one column, the tree is usable, no horizontal scroll.
- Dark mode: the toggle flips the shell and the tree; no unreadable text.
- Architecture: `src/` imports nothing from `site/` or `templates/`.
- Game Buddy is not a build dependency: the build succeeds with the network disabled and makes no
  request to `buddy.pandaqi.com`.

## Cut line

- No game images, cover art, accounts, favorites, comments or server search.
- No other languages in the gallery shell; the tree component's localization is not a gallery
  feature. (A Dutch demo lives in M8.)
- No auto-written rules text.
- No per-game themes or fonts.
- No animation beyond CSS hovers and the tree's existing transitions.
- No CMS. A template is a text file and a pull request.

## Done when

- The minimum launch set (ten popular + three Pandaqi) validates and reads well; at least three use
  the heading syntax. The Game Buddy catalogue is the backlog, not a launch requirement.
- Every game has one page, a one-page print, a downloadable source and an official-rules link.
- Filters, search, Play, Print, Edit and source view work on desktop and a 360 px screen.
- The site uses the Pandaqi tokens and the `pandaqi` tree theme in light and dark mode.
- The site is live on the custom domain, and a fresh clone can build it with one command.
- The package has no dependency on the gallery, and the gallery adds no dependency to the package.
