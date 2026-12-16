# Contributing

Thanks for helping. Keep the code easy to read and easy to change.

## The size rule

- A code file has **at most 500 lines**.
- One folder has **at most 12 entries** (files or folders).

`bun run check:size` checks both rules. It runs before every `bun run test`. A pull request that breaks the rule fails.

When a file grows too large, split it by responsibility. Do not cut it in half at an arbitrary line. Each new module needs one clear job. Its name should say that job. A folder that grows too large gets subfolders with clear names. `layout/layered/` is one example for the phases of a layout engine.

The rule applies to code in `src/`, `site/`, `scripts/` and `tests/`, including CSS.

- It does not apply to generated output, documentation, templates or test fixture data.
- The locale data folders (`src/i18n/messages/`, `src/i18n/global/`, `site/app/locales/`) are exempt from the folder entry count. Each language adds one file. The 500-line file limit still applies.
- Stylesheets follow the same rule. `src/theme/parts/` and `site/styles/` hold the sections. The build joins them into one file.

## Where code lives

- `src/entries/`: the public package entry points. These are the only files that glue domains together.
- `src/lib/`: small shared leaves with no domain dependencies, such as `version.ts` and `share.ts`.
- `src/model/`, `src/parser/`, `src/layout/`, `src/render/`: the pure pipeline.
- `src/interact/`: the `Diagram` facade and its feature modules.
- `src/editor/`: the optional editor.
- `site/app/`: the gallery site. Use one module per page concern.
- `src/theme/parts/` and `site/styles/`: stylesheets by page area.

The dependency rules in `tests/unit/architecture.test.ts` keep the layers apart.

- The parser and the model must not touch the DOM.
- The core must not import the parser or a preset.
- The package must not import from the gallery or templates.

For setup, architecture notes and full guides, start with [docs/index.md](docs/index.md) and [README.md](README.md).

## Checks

```bash
bun run typecheck
bun run test
bun run build
bun run build:gallery
bun run docs:build
```

- `bun run test` includes the size check, the locale check and all unit tests.
- Browser tests: `bun run test:e2e`.
- Game Buddy builds: `bun run check:without-rules-aid <folder>` checks that a build without Rules Aid contains no tree chunks or library strings.
- A new language needs no code changes. Read the [language guide](docs/guide/i18n.md) for the data files and generator.
- Gallery languages can be limited at build time with `GALLERY_LANGS=en,nl`. English is always included. This keeps the build small when you do not need every translation.
