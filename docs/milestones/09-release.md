# M9 — Docs, release and launch

> **Status:** the code, the docs and the release workflow are done. npm publish, GitHub Pages, the launch post and the pandaqi.com loader change are manual release steps. The last one is covered by [the pandaqi guide](../guide/pandaqi.md).

**Goal:** ship it: documentation for both syntaxes and the generic core, a clean npm release, final accessibility/print/Hugo checks, and one real Pandaqi rulebook that uses a tree.

**Time:** about one day. **Depends on:** [M6](06-editor.md), [M7](07-gallery.md), [M8](08-generality.md).

Part of the [roadmap](../../ROADMAP.md).

## Documentation

VitePress in `docs/`, deployed to GitHub Pages. Exclude the internal milestones:

```ts
// docs/.vitepress/config.mts
export default defineConfig({
  title: "PQ Gametrees",
  description: "Decision trees and connected diagrams for game rules.",
  base: "/pq-gametrees/",
  srcExclude: ["milestones/**"],
  themeConfig: { /* nav + sidebar */ }
});
```

Pages, thirteen in total:

| Page | Content |
| --- | --- |
| `index.md` | Hero, one screenshot, "Try the gallery", install in three lines |
| `guide/getting-started.md` | Link + script + element + programmatic; CSS; browser support |
| `guide/syntax.md` | Both formats: outline and Markdown headings, `-->`, `[yes]` labels, heading attribute lines, tabs, attributes, media, edge styles |
| `guide/layout.md` | Directions, metrics, ports, edge styles, group boxes, manual positions, no-overlap rules |
| `guide/themes.md` | The token contract, `pandaqi`, `neutral`, a custom theme, light/dark |
| `guide/media.md` | Images, icons, backgrounds, alt text, edge icons, export caveats |
| `guide/walk.md` | Walk mode, trace, keyboard, screen-reader notes, motion |
| `guide/print.md` | Print/PDF, one-page limits, SVG/PNG export, image limits |
| `guide/editor.md` | Edit, drafts, format switching, share links, file sources |
| `guide/rulebook.md` | pq-rulebook snippet, `rule:`, `autoBind`, follow, Hugo shortcode |
| `guide/i18n.md` | Messages, locale, RTL, long strings, adding a locale |
| `guide/core.md` | `Diagram`, presets, custom layout/shape/theme; the three M8 demos |
| `reference/api.md` | Every option, method, event and export |

Add a live example only where it earns its place: one iframe of a gallery page or a static
screenshot. Do not build an interactive docs playground in v1.

`.github/workflows/docs.yml`: build with Bun, upload the VitePress output, deploy to GitHub Pages.
Set Pages to "GitHub Actions" in the repo settings once.

## README

Keep it under 140 lines:

1. Name, one-line pitch, one screenshot.
2. Why: decision trees beat walls of rules for a first play.
3. Install: `bun add @pandaqi/pq-gametrees` / `npm install ...`.
4. Three ways to mount, each in five lines.
5. The syntax in ten lines, in both formats (side by side or one after the other).
6. Links: gallery, docs, npm, license.
7. Development: `bun install`, `bun run dev`, `bun run test`, `bun run build`.
8. Browser support: current Chrome, Firefox, Safari. No IE.
9. A one-line note that the core is generic and `GameTree` is the game preset.

Take the screenshot from a real rendered tree (Playwright or the browser), 1200×630 or similar.
Commit it under `docs/public/`. Use it in the README and as the OG image if it fits.

## Release workflow

Copy the shape of `pq-midi/.github/workflows/release.yml`. It is the requested manual bump → tag →
npm → GitHub release pattern. (`pq-rulebook` uses the same pattern; use it as a fallback if the
pq-midi file has drifted.)

`.github/workflows/release.yml`:

- Trigger: `workflow_dispatch` with `bump`: choice `patch`, `minor`, `major`; default `patch`.
- `permissions: contents: write`; `concurrency: release`.
- Only run on the default branch.
- Bun latest + Node 22 with `registry-url: https://registry.npmjs.org`.
- Fail early with a readable message if `NPM_TOKEN` is missing.
- Install `--frozen-lockfile` when `bun.lock` is committed.
- `bun run typecheck`, `bun run test:unit`, `bun run build`, `bun run build:gallery`,
  `bun run docs:build`, install Chromium, `bun run test:e2e`.
- Bump and tag:
  - Read name and version from `package.json`.
  - If `npm view "$NAME@$VERSION"` fails, this is the first release: tag the version as it is.
  - Otherwise `npm version "$BUMP" -m "Release %s"`.
  - Configure the GitHub Actions bot as the committer.
- Push `HEAD --follow-tags`.
- `npm publish` with `NODE_AUTH_TOKEN`.
- `gh release create "v$VERSION" --title "v$VERSION" --generate-notes` with
  `dist/pq-gametrees.global.js` attached as "Browser bundle (IIFE): `globalThis.PQ_GAMETREES`".
  Optionally attach `dist/core.js` and `dist/hugo` as a framework/Hugo zip.

One-time setup:

- A granular npm token with read/write on `@pandaqi/pq-gametrees`, stored as `NPM_TOKEN`.
- `publishConfig.access: "public"` in `package.json`.
- `prepublishOnly: "bun run build"` so the tarball matches the tag.
- `version` starts at `0.1.0`. Before the launch run, set it to `1.0.0` in `package.json`.
  The first-release path then tags `1.0.0` directly. (The alternative is to publish `0.1.0`
  first, then run the workflow with `major`.)

Before the first release:

- [ ] `bun pm pack --dry-run` lists only `dist/`, `templates/`, `README.md`, `LICENSE.md`,
      `package.json`. `dist/` includes `core.js`, `style.css` and `hugo/`.
- [ ] Pack the tarball into a temp folder. Import each entry (`import()`) and mount a tree from
      `dist/` in a blank HTML page. Check the `.d.ts` files exist and `dist/core.d.ts` exports
      `Diagram`, `GraphDoc`, `LayoutEngine` and `Preset`.
- [ ] `bun add @pandaqi/pq-gametrees` in a fresh temp project, follow the README, and look at the
      page. Also import `@pandaqi/pq-gametrees/core` and mount a hand-built doc.
- [ ] The Hugo shortcode and partial are in `dist/hugo/` at `_shortcodes/` and `_partials/`.
- [ ] No secrets, no `.env`, no local paths in the package.

No staging, no canary, no provenance setup, no changelog file. `--generate-notes` is enough.

## CI

One fast job on push and pull request:

1. `bun install --frozen-lockfile`
2. `bun run typecheck`
3. `bun run test:unit`
4. `bun run build`
5. `bun run docs:build`
6. `bun run build:gallery`

E2E stays in the release workflow. No coverage threshold, no security scanner, no preview
deployment. The release gates on e2e; the push CI stays under a few minutes.

## Final checks

Do these once, at the end. They are manual on purpose.

| Check | How | Pass |
| --- | --- | --- |
| Accessibility | axe on the gallery index, one game page, the editor, the rulebook demo and the three M8 demos | No serious or critical issues |
| Keyboard | Walk a tree and edit a node with only the keyboard | Everything reachable, focus visible |
| Responsive | 320, 768 and 1440 px: gallery, game page, detail sheet, editor, M8 demos | Usable, no horizontal scroll, tree fits or pans |
| Themes | `pandaqi` light and dark, `neutral`, and the M8 custom themes | No unreadable text; chrome and graph match |
| Syntax | Parse the outline and heading Catan fixtures, a heading with `[yes]`/inline jumps, a tab-indented file and a `->`-in-text file | All work; the same graph |
| Print | Print Catan, Wingspan and the 40-node flow to PDF | One page each, readable, no clipped text |
| Hugo | Build one real Pandaqi-Studio rulebook with the shortcode and a page-bundle `.gametree` | Tree mounts after `onReady`; heading ↔ node sync works |
| pq-rulebook | Click a node and a section header in the real rulebook | Both directions work after folding |
| Media | A node with a left image, a top image, a background image and an edge icon | No overlap; alt text present; export caveat documented |
| Groups | Org chart departments and lore factions | Boxes contain their members; ranking is unchanged |
| Localization | Dutch lore page and a long-string fixture at 320 px | No clipping; `lang` set; no hard-coded toolbar text |
| Motion | `prefers-reduced-motion: reduce` | No smooth pan/draw-in; still usable |
| Browsers | Chrome, Firefox, Safari: render, walk, print preview | No broken layout or console errors |
| Bundle sizes | `gzip -c dist/index.js dist/core.js dist/pq-gametrees.global.js dist/editor.js` | Record the numbers in the README; no hard target beyond M8 |
| Clean build | Fresh clone, `bun install --frozen-lockfile`, build all three targets | Passes without local state |
| Docs links | Click every nav and sidebar link; check the npm and GitHub links | No 404 |
| Dogfood | Put one real Pandaqi rulebook page online with its tree | The heading ↔ node sync works in production |
| Old module | The old `pq-trees` consumer is migrated or has an explicit follow-up | No new code extends it |

Do not claim a performance number you did not measure. Do not say "accessible" without the axe run
and the keyboard pass.

## Launch

- [ ] Gallery live at `gametrees.pandaqi.com` with HTTPS.
- [ ] Docs live on GitHub Pages; the gallery nav points at them.
- [ ] npm `1.0.0` published; the fresh-project install works, including `./core`.
- [ ] GitHub release with the browser bundle.
- [ ] README screenshot and all links correct.
- [ ] One real Pandaqi rulebook uses a tree (the best demo there is).
- [ ] One Pandaqi-Studio rulebook page uses a page-bundle `.gametree` with `format: headings`.
- [ ] A short post on pandaqi.com: one image, one link, three sentences. No marketing campaign.
- [ ] Ask three people to follow one tree without help. Fix the first confusion they hit.

## Definition of done

The original goals, mapped to where they are finished:

| Goal | Milestone |
| --- | --- |
| Simple syntax that connects rules | M1 |
| Beautiful decision trees on web pages | M3, M5 |
| Mount in pq-rulebook; click a heading and see the step | M5 |
| Print, PDF, images, export the final version | M3 |
| Change the look and behavior through syntax, settings or UI | M3, M4, M6 |
| Hover, trace, click, move, connect and sever | M4, M6 |
| Share, templates, edit the text file when it is wrong | M6, M7 |
| A framework build and a static gallery build | M0, M7 |
| A generic core that handles non-game connected diagrams | M0, M8 |
| Both Markdown-like and outline syntaxes, `-->`, tabs | M1 |
| Pandaqi-native neutral theming | M3 |
| Responsive, zoomable, configurable visuals | M2, M3, M4 |
| A manual release that bumps, tags, publishes and opens a GitHub release | M9 |
| Lean: no new production dependencies, no backend, no staging | All |

If time runs short, the order of cuts is: extra templates (keep ten), extra docs pages (keep six),
the third M8 demo (keep the org chart and the process flow), then per-game polish. Do not cut keyboard access, print fit,
the editor's undo, the `pandaqi` theme, or the M8 generality check. Those are the product.

## Done when

- All three builds pass from a clean clone.
- The npm package installs and mounts in a fresh project, from both the main entry and `./core`.
- The gallery and docs are live and linked from each other.
- One real rulebook uses a tree in production, and the Hugo shortcode path is proven.
- Every row in the definition of done is true, not planned.
