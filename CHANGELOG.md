# Changelog

## 1.2.0 (not released)

- `.rulesaid` is a second name for `.ruletree`. Old trees keep opening.
- `mount(element, options)` puts a tree on a page. A site can pass `lang`, `display`, `motion` and `sound`, and change them later.
- The element `<pq-rules-aid>` takes the same settings and sends `ready` and `error`.
- A command: `pq-rules-aid new`, `check`, `preview` and `export`.
- `describe` and `check` are exported from `./core`. A schema of the frontmatter is at `./schema`.
