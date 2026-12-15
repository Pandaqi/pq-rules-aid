# M0 — Foundations

> **Status:** done. Typecheck, unit tests, the package build and the pack check pass.

**Goal:** a green, nearly empty repository with the big decisions locked, so every later milestone only adds one island.

**Time:** half a day. **Depends on:** nothing. **Unlocks:** all other milestones.

Part of the [roadmap](../../ROADMAP.md).

## What we are building

A small graph-and-diagram engine with a **rules-aid preset**, not a rules-aid-only renderer.

- The **core** (`Diagram`) owns the graph model, layout contract, SVG renderer, interaction, settings, themes and messages. It knows nothing about game rules or `?` decisions; walk mode is a generic interaction that a preset can enable.
- The **preset** (`RulesAid`) provides the rules-aid defaults: the `.ruletree` syntax, action/decision/end kinds, rulebook links and the walk feature flag. It is a thin layer over the core.
- `@pandaqi/pq-rules-aid/core` must be useful for an org chart, a process flow or a lore graph without importing the game parser. M8 proves this with three demos. If that proof finds a missing extension point, fix the core there; do not fork.

The v1 product is still a beautiful decision tree for board-game rules. The core is generic because retrofitting generality later is exactly the failure this plan must avoid.

## Decisions to lock now

Do not revisit these later unless a milestone proves one wrong. Write them in the README at M9.

| Area | Decision | Why |
| --- | --- | --- |
| Name | Keep `@pandaqi/pq-rules-aid`; public tree class `RulesAid`, generic class `Diagram`; files `.ruletree` and `.ruletree.md`. | The repo and domain already say "ruletrees". Avoid the name `pq-trees`: it is a computer science term **and** Pandaqi-Studio already has a small Canvas module at `assets/lib/pq-trees`. Do not extend that module; M5 replaces its use. |
| Architecture | Generic core plus presets. `RulesAid` is the game preset; `Diagram` is the core. | Themes, layout, line styles, media and localization belong in the core. A game-only API would make M8 a rewrite. |
| UI framework | None. Vanilla TypeScript and direct DOM. | The library must drop into any page and add no runtime dependencies. pq-rulebook is vanilla too. The UI is one toolbar and two small panels, not an app. |
| Drawing | SVG with native `<text>` (no `foreignObject`). | Themes through CSS, crisp print, keyboard focus, and PNG export without extra libraries. |
| Layout | Our own layered layout (about 300–400 lines) plus a manual engine and a `LayoutEngine` function interface. | dagre and elkjs are larger than this whole library. We need layered trees, cycles, merges, components and freeform pins; a custom engine is a function, not a plugin registry. |
| Syntax | Two equal formats: indented outline and Markdown-style headings. Front matter chooses `format: outline` or `format: headings`; `.ruletree.md` implies headings. Edge labels use `[label]` in both; a heading can put its jump on the same line. | The outline reads like rules; the heading form reads like Markdown. Both produce the same graph and both must round-trip. See [M1](01-format-parser.md). |
| Jumps | Double arrow `-->` only. `->` and `=>` are plain text. A heading can put its link jump on the same line when it needs no extra edge attributes. | The user writes `->` and `=>` in ordinary rules text. `-->` does not collide with either. |
| Indentation | Spaces and tabs are equal. Tabs advance to the next 4-column tab stop; mixed indentation is normal. | Rejecting tabs creates bugs for users who paste text. Canonical output uses two spaces, but input is never punished for tabs. |
| Model | A graph of nodes and edges. `kind` is a string; `action` and `decision` are presets. Edges carry style, dash, arrow, ports, icon and label. | Another framework can add kinds and edges without forking the core. |
| Grouping | `group` draws a visual box around its member nodes; ranking is unchanged. No swimlane layout in v1. | Covers labeled clusters without a second layout engine. A cluster algorithm can come later. |
| Themes | A neutral token layer. All chrome uses tokens. Built-ins: `pandaqi` (default, maps to the site's `--pq-*` tokens) and `neutral` (grayscale/currentColor). Unknown names fall back to `neutral`. | The library must not impose a palette. The Pandaqi theme should look native on pandaqi.com in light and dark mode. See [M3](03-renderer.md). |
| Responsiveness | Fit the container, re-read responsive tokens, no overlap in automatic layout, zoom/pan, four layout directions, compact chrome. | Doing this in a web page is the advantage over a PDF. The graph stays readable at 320 px and in print. |
| Rotation | Four semantic directions (`down`, `right`, `up`, `left`), re-laid out so text stays upright. Free arbitrary rotation is not a v1 goal; a host can apply a CSS transform if it insists. | Rotated text and hit-testing are worse than a re-layout. Four directions cover portrait, landscape and print. |
| Media | Images and icons inside nodes; icons on edge labels. Images have explicit size or an aspect ratio; icons are built-in tokens or URLs. | This is a long-term requirement. Reserving space keeps layout deterministic. |
| Localization | Every UI string goes through a `Messages` table. `en` ships; `locale`, `dir` and long-string tests prove the seam. No i18n dependency. | Hard-coded English in the toolbar would make every future framework copy a fork. |
| Motion | A small motion layer: selection/path transitions, walk pan and an optional draw-in. `prefers-reduced-motion` and `motion: "reduced"` disable it. | Motion should support the walk, not become a physics engine. Layout morphing is a later effect. |
| Export | SVG and PNG from the browser; PDF through the print dialog. Images are best-effort in export (see M3). | A PDF library is large and gives worse text than the browser's print engine. |
| Data | Local-first. No server, no accounts, no database. Share by text, file or URL. | Keeps hosting static and the code small. |
| Modes | `read` and `walk` in the core. `edit` in a separate entry point. | The editor is the biggest module and most pages never need it. |
| Views | Tree and list in v1. Print uses the tree. | Two useful views for one layout; more views are the host page's job. |
| Old module | Pandaqi-Studio's `assets/lib/pq-trees` (Canvas, gray boxes, `=` parser, no theme/zoom/media) is replaced, not extended. | It is the exact small-and-rigid failure mode this project exists to avoid. See [M5](05-integration.md). |

## Flexibility audit

This is the answer to "are we certain this is flexible enough?" It is checked again in [M8](08-generality.md), with a demo for every row.

| Requirement | In v1 | Extension point | Proof |
| --- | --- | --- | --- |
| Retheming everything, including chrome | Token contract in `style.css`; `pandaqi` and `neutral`; every toolbar, panel, input and state uses tokens | Any `[data-theme="..."]` block, or override the variables on one container | M3 visual check; M8 custom theme |
| Decide layout flow | Layered engine, manual/pinned engine, four directions, rank/sibling/component gaps, node width, padding, ports | `LayoutEngine` function; `layout.engine` | M2; M8 org chart and lore graph |
| Lines and connections | Curve, orthogonal, straight; solid, dashed, dotted; end/both/no arrow; width; labels; self-loops; back edges | `route` function or a custom engine returning `LayoutResult.routes` | M3; M8 process flow |
| Localization | `Messages`, `locale`, `dir`, no hard-coded UI strings, placeholder interpolation | Add a message object; no code change | M4; M8 Dutch/long-string demo |
| Images and icons in nodes/on edges | Node images/icons; edge icons or icon-sized images | Preset `shapes`/`icons` maps; host CSS | M3; M8 org chart |
| Responsive, any space | Container-query tokens, `ResizeObserver`, fit, zoom/pan, compact toolbar, bottom sheet, print | Host CSS; `layout` options | M4 at 320/768/1440 px |
| Animations/effects | Selection, path and walk transitions; optional draw-in; reduced motion | CSS variables and the `motion` option | M4 |
| Connected diagrams, not just trees | Multiple roots, merges, cycles, self-loops, disconnected components, manual positions | Core `Diagram` + `GraphDoc` | M8 lore graph and process flow |
| Group boxes | `group` draws a visual box around its member nodes; it does not affect ranking. No swimlanes. | A cluster/swimlane engine later | M8 org chart and lore graph |
| Huge graphs | 200 nodes responsive; 1000 nodes is not a target | Custom engine; virtualize in the host | M2 performance check |
| Free arbitrary rotation | No; four layout directions | Host CSS transform, with the known text/hit-testing cost | Deliberate cut |

## Schedule

| Path | Milestones | Result | Rough time |
| --- | --- | --- | --- |
| Fast core | M0, then M1–M3 with one direction and the neutral theme | Parse, lay out, draw and print a tree, with both syntaxes | 3–4 focused days |
| Usable library | M0–M5 | Add walk/trace, responsive settings, embedding and the pq-rulebook/Hugo binding | 5–6 days |
| Full launch | M0–M9 | Add the editor, gallery, generality proof, docs and the npm release | 11–13 days |

The brief's "a day or two" is the smallest fast core, not the full product. M8 is a proof, not a second product; if it finds a gap, fix the core there, then re-run the affected checks.

## Lessons to borrow (30 minutes, no code copied)

| Source | Take this | Leave this |
| --- | --- | --- |
| React Flow / xyflow | Node and edge interaction patterns, fit-to-view, controls, a clear "custom node" story. | The React runtime and the full editor scope. |
| Mermaid | A text format makes diagrams cheap to write and diff. | Vague errors and a layout you cannot steer. Our parser must name the line and the fix. |
| dagre, ELK (Sugiyama) | Ranks → order → coordinates → edge routes. Dummy nodes for long edges. | The dependency and the hundreds of options. |
| pq-rulebook | Optional integration, a documented global API, print mode, the release workflow. | Making the rulebook depend on a tree at runtime. |
| Pandaqi-Studio | The `--pq-*` design tokens, the `pandaqi-woodland` fonts, the Hugo page-bundle pattern, the `loadRulebook({ onReady })` timing. | Copying the whole site theme into the library. |
| Pandaqi-Studio `pq-trees` | A working tree parser and layered placement to learn from. | Its fixed Canvas palette, `=`-only syntax, single direction, no theming, no zoom, no media. |
| Excalidraw | Direct manipulation, local-first editing, friendly UI. | A general-purpose drawing tool. |

## Folder layout

```
src/
  core.ts               generic API: Diagram, Preset, layout/render contracts, themes, messages
  index.ts              public game preset: RulesAid, mountAll, parse, stringify, types
  auto.ts               auto-mount [data-rules-aid] and <pq-rules-aid>
  global.ts             global entry: ESM + IIFE (globalThis.PQ_RULES_AID)
  editor.ts             editor add-on (imports the core; never the reverse)
  rulebook.ts           optional pq-rulebook adapter
  model/                graph types, queries, pure edit operations
  parser/               outline + heading parsers, stringify, diagnostics
  layout/               measure, layered, manual, routes, directions
  render/               SVG output, shapes, edges, media, icons, print
  interact/             controller, gestures, walk mode, settings, accessibility
  editor/               panel, inline edit, undo, persistence, share links
  theme/                style.css, token contract, pandaqi + neutral
  i18n/                 messages/en.ts, format.ts
  element/              <pq-rules-aid> custom element
  presets/              rules-aid.ts (the default preset)
  rulebook/             selectors + adapter
hugo/
  _shortcodes/ruletree.html
  _partials/pq-rules-aid-assets.html
tests/
  unit/                 parser, layout, ops, i18n, architecture guard
  e2e/                  Playwright smoke tests
  fixtures/             .ruletree and .ruletree.md files
templates/              both formats, for the gallery
site/                   gallery source (not imported by the library)
scripts/                build, gallery build, dev server
examples/               basic.html, editor.html, rulebook.html, generality/
docs/                   VitePress site + milestones
```

## Steps

- [ ] Run `bun init` only if needed; otherwise write `package.json` by hand. Add `bun.lock` to git.
- [ ] Install dev tools: `bun add -d typescript @types/bun happy-dom playwright axe-core vitepress`.
      `@types/bun` is types only; it carries no runtime code.
- [ ] Install the test browser once: `bunx playwright install chromium`.
- [ ] Add `tsconfig.json` with `strict: true`, `target: ES2022`, `module: ESNext`,
      `moduleResolution: Bundler`, `lib: ["DOM", "DOM.Iterable", "ES2022"]`,
      `types: ["bun"]`, `noEmit: true`. Add `tsconfig.build.json` for declarations only.
- [ ] Add `.gitignore`: `node_modules/`, `dist/`, `dist-gallery/`, `docs/.vitepress/cache/`,
      `docs/.vitepress/dist/`, `test-results/`, `.DS_Store`.
- [ ] Add `LICENSE.md` (MIT) and a short `README.md` stub.
- [ ] Add the build script and stub entries: `src/index.ts` (`RulesAid`), `src/core.ts` (`Diagram`),
      `src/auto.ts`, `src/global.ts`, `src/editor.ts`, `src/rulebook.ts`. Prove the pipeline before
      writing features.
- [ ] Add the `Preset` type to `src/core.ts` and a stub `src/presets/rules-aid.ts` with the walk
      feature flag. `RulesAid` wraps it. This split is created in M0, not retrofitted in M8.
- [ ] Add `tests/unit/architecture.test.ts` (see below).
- [ ] Add `examples/blank.html` that loads the built global bundle and prints the version.
- [ ] Add CI (see below).
- [ ] Commit. This is the baseline every milestone returns to.

## `package.json` sketch

```json
{
  "name": "@pandaqi/pq-rules-aid",
  "version": "0.1.0",
  "type": "module",
  "description": "Turn game rules and connected processes into beautiful, interactive diagrams.",
  "license": "MIT",
  "author": "Pandaqi",
  "homepage": "https://rulesaid.pandaqi.com",
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
    "./core": { "types": "./dist/core.d.ts", "default": "./dist/core.js" },
    "./parser": { "types": "./dist/parser/index.d.ts", "default": "./dist/parser/index.js" },
    "./auto": { "types": "./dist/auto.d.ts", "default": "./dist/auto.js" },
    "./editor": { "types": "./dist/editor.d.ts", "default": "./dist/editor.js" },
    "./rulebook": { "types": "./dist/rulebook.d.ts", "default": "./dist/rulebook.js" },
    "./global": { "types": "./dist/global.d.ts", "default": "./dist/global.js" },
    "./style.css": "./dist/style.css",
    "./hugo/*": "./dist/hugo/*",
    "./package.json": "./package.json",
    "./*": "./dist/*"
  },
  "files": ["dist", "templates", "README.md", "LICENSE.md"],
  "sideEffects": ["./dist/style.css", "./dist/auto.js", "./dist/global.js"],
  "scripts": {
    "dev": "bun run scripts/serve.mjs",
    "build": "bun run scripts/build.mjs",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "bun test tests/unit",
    "test:unit": "bun test tests/unit",
    "test:e2e": "bun run build && bun test tests/e2e",
    "build:gallery": "bun run scripts/build-gallery.mjs",
    "docs:dev": "vitepress dev docs",
    "docs:build": "vitepress build docs",
    "prepublishOnly": "bun run build"
  },
  "publishConfig": { "access": "public" }
}
```

Production dependencies stay empty. The package ships no CSS inside the JS: pages link
`dist/style.css` once. That avoids a generated CSS string that can go stale.

## Build

`scripts/build.mjs` uses `Bun.build` and Node's `fs` (no shell commands, so it works on Windows):

```js
// Entries, all ES modules except the global bundle:
//   src/index.ts   -> dist/index.js
//   src/core.ts    -> dist/core.js
//   src/parser/index.ts -> dist/parser/index.js
//   src/auto.ts    -> dist/auto.js
//   src/editor.ts  -> dist/editor.js
//   src/rulebook.ts-> dist/rulebook.js
//   src/global.ts  -> dist/global.js               (esm; assigns globalThis.PQ_RULES_AID)
//                     dist/pq-rules-aid.global.js  (iife, globalName: "PQ_RULES_AID")
// Then copy src/theme/style.css -> dist/style.css.
// Then copy hugo/ -> dist/hugo/.
// Then `tsc -p tsconfig.build.json` writes the .d.ts files into dist/.
```

Use `target: "browser"`, `minify: true`, `sourcemap: "linked"`, and a banner with the version.
Clean `dist/` with `rmSync` at the start. Fail the script on the first build error.

`scripts/serve.mjs` starts `Bun.serve` on `127.0.0.1` and serves a root folder. Defaults: the repo
root and port 4173, so `examples/` can load `dist/`. Pass a root and port as arguments for other
builds. It returns the server, so e2e tests can start it on port `0` and read `server.port`.

`test` runs unit tests only. `test:e2e` builds first and then runs the Playwright tests; it needs
`bunx playwright install chromium` once.

## Island rules

| Module | May import | Must never import |
| --- | --- | --- |
| `model` | nothing | parser, layout, render, DOM |
| `parser` | model, i18n message keys | layout, render, interact, editor |
| `layout` | model, a `measure` callback | render, interact, editor, parser, DOM |
| `render` | model, layout, icon paths | parser, interact, editor |
| `interact` | model, layout, render, i18n | parser, editor |
| `core` | model, layout, render, interact, i18n | parser, preset, rulebook, editor |
| `presets/rules-aid` | core, parser, model | rulebook, editor |
| `index` | core, preset, parser | editor, rulebook |
| `rulebook` | index/core public API | editor |
| `editor` | all of the above, model ops | rulebook, site |
| `element` | index, interact/controller | editor, parser |
| `auto` | index, element | editor, rulebook |

`Diagram` lives in `src/interact/controller.ts`; `RulesAid` is the preset wrapper in
`src/presets/rules-aid.ts`. `src/core.ts` must build and run without `src/parser/` or
`src/presets/`. `auto` skips `#rulebook-content` and `.rulebook-shell`, because pq-rulebook replaces
that content on load; the rulebook adapter is the only owner inside a rulebook.

Enforce this with `tests/unit/architecture.test.ts`: read every file in `src/`, match its imports,
and assert that forbidden pairs never appear. About 50 lines, no dependency, catches drift on day one.

## Package `version`

Start at `0.1.0` while building. Before the launch release, set it to `1.0.0` (see [M9](09-release.md)).

## CI

`.github/workflows/ci.yml`, on push and pull request:

- [ ] `oven-sh/setup-bun@v2`, then `bun install --frozen-lockfile`.
- [ ] `bun run typecheck`.
- [ ] `bun run test:unit`.
- [ ] `bun run build`.
- [ ] `bun run build:gallery` once the gallery exists (M7).
- [ ] `bun run docs:build` once docs exist (M9).

Keep e2e out of the push CI at first: the browser download is slow. Run it on `workflow_dispatch`
and in the release workflow (M9). One browser (Chromium) is enough.

## Risks and answers

| Risk | Answer |
| --- | --- |
| The core is too small and becomes rigid. | The core is a graph model with function interfaces, not a tree-only API. M8 builds three non-game diagrams against `./core` before release. If one needs a new field, add it to the model, not a fork. |
| Generality turns into a plugin framework. | Exactly one extension seam per concern: `layout.engine`, `render.shapes`, `route`, `messages`, CSS themes, presets. No registry, no adapter zoo. |
| The outline syntax cannot express real rules. | M1 gate: parse Catan and one Pandaqi game in both formats, plus a 40-node flow, before M2. Revise the format there, never later. |
| Heading syntax is ambiguous with colons. | The first `word:` is the ID; to keep a colon in the text, write `## note: Note: something`. Tests cover it. |
| Tabs produce different levels. | Indentation is measured in columns with a 4-column tab stop. Mixed tabs/spaces that land on the same column are siblings. Tests cover it. |
| The default theme cannot match pandaqi.com. | `pandaqi` maps to `--pq-*` tokens and inherits light/dark automatically; fallbacks are the actual Pandaqi values. A visual check against a real rulebook page is in M5/M9. |
| pq-rulebook waits for window load and replaces its source. | M5 mounts from `loadRulebook({ onReady })` inside `api.node`; `auto` skips `#rulebook-content`. The site's existing `rulebook-default.ts` passes `onReady`, so there is only one loader. |
| Hugo page bundles do not resolve tree files. | The shortcode tries `.Page.Resources.GetMatch`, then `resources.Get`, then a raw URL. M5 documents all three locations. |
| The layout looks messy. | M2 eyeball gate on four fixtures. Add barycenter sweeps. Cut long-edge avoidance if needed. |
| Printing a tall tree splits badly. | v1 fits one page and warns when the scale drops below 55%. Splitting is a later patch. |
| Vanilla UI costs too much time. | One toolbar, two panels, no component system. The editor is the only complex screen. |
| Scope creep. | Every milestone has a cut line. No accounts, no collaboration, no backend, no AI. |

## Done when

- `bun install`, `bun run typecheck`, `bun run test:unit`, and `bun run build` pass.
- `dist/index.js`, `dist/core.js`, `dist/index.d.ts`, `dist/style.css`,
      `dist/pq-rules-aid.global.js` and `dist/hugo/_shortcodes/ruletree.html` exist.
- `examples/blank.html` loads the built global bundle without console errors.
- `bun pm pack --dry-run` lists only `dist/`, `templates/`, `README.md`, `LICENSE.md`, and `package.json`.
- The architecture test passes, including the `core` → no parser/preset rule.
