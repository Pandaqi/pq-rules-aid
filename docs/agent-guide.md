# Guide for agents

A tree is one plain text file: `.ruletree` or `.rulesaid`.

## Format

```
---
title: Your turn
start: draw
---

Draw one card @draw
  Can you play it? @can {kind: decision}
    [yes] Play it @play {kind: end}
    [no] --> @draw
```

- Indent a line to put it after the line above it.
- `@name` names a step. `--> @name` jumps to it.
- `[yes]` labels the link into a step.
- `{kind: decision; note: "..."}` adds details.
- `name.ruletree.md` uses `#` headings instead of indents.
- `name.nl.ruletree` is the Dutch version of `name.ruletree`.

## Commands

```
pq-rules-aid new turn
pq-rules-aid check turn.ruletree --json
pq-rules-aid preview turn.ruletree
pq-rules-aid export turn.ruletree
```

`check --json` prints `{ ok, problems: [{ file, line, what, why, fix }], data }`. Exit code 0 is good, 1 is a mistake in the tree, 2 is wrong use.

## On a page

```html
<pq-rules-aid src="turn.ruletree" lang="en" display="dark"></pq-rules-aid>
```

```js
import { mount } from "@pandaqi/pq-rules-aid";
const aid = mount(element, { src: "turn.ruletree", motion: "still" });
aid.on("ready", () => {});
aid.destroy();
```
