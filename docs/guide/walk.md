# Walk mode

Walk mode shows one step at a time. The reader picks an outcome and moves on. The rest of the tree stays visible.

<LiveTree tree="wingspan-turn" height="460px" />

Use the **Play this tree** button in the toolbar, or call:

```ts
tree.play()
tree.play("roll")
tree.stop()
```

- `play()` starts at the start step.
- `play(id)` starts at a given step.
- `stop()` returns to read mode.

The toolbar button changes to **Exit walk mode** while a walk is active.

## What the reader sees

- A bar with the current step and its note.
- One button per choice.
- A **Back**, **Start over**, and **Exit walk** button.
- The chosen path highlighted in the tree.
- The other steps dimmed, so the current choice stands out.

A choice button uses the edge label. Without a label it uses the target text. With one unlabeled choice, the button says **Continue**.

A step with no choices shows **End of this path**. The walk does not move further. Use **Back** or **Start over**.

## Use it

1. Click **Play this tree**.
2. Read the current step.
3. Click the choice that matches what happened.
4. Repeat until the path ends.
5. Click **Exit walk** to return to read mode.

- **Back** returns one step and keeps the earlier path.
- **Start over** returns to the first step of this walk.
- **Exit walk** returns to read mode and selects the current step.

## Start in walk mode

Pass `mode: "walk"` to open the tree in walk mode:

```ts
new RulesAid(host, { text, mode: "walk" })
```

The custom element accepts the same setting:

```html
<pq-rules-aid src="/trees/turn.ruletree" mode="walk"></pq-rules-aid>
```

A data host uses `data-mode`:

```html
<div data-rules-aid data-src="/trees/turn.ruletree" data-mode="walk"></div>
```

Start at a specific step with `play("step-id")`. The detail card also has **Start here** on every step.

## Voice callouts

The toolbar shows a **Voice** button when the browser supports the Web Speech API.
Click it to read the current step aloud. Turn it off to stop speech at once.

- In walk mode, the voice reads the current step, its note and its choices.
- In read mode, selecting a step reads that step.
- The voice uses the active interface language.
- The tree keeps callouts short. It does not read the whole tree.
- The browser hides the button when speech is unavailable.

Start with voice on:

```ts
new RulesAid(host, { text, voice: true })
```

Change it later:

```ts
tree.setVoice(true)
tree.voice // true
```

The custom element and data attribute accept the same setting:

```html
<pq-rules-aid src="/trees/turn.ruletree" voice="true"></pq-rules-aid>
```

```html
<div data-rules-aid data-src="/trees/turn.ruletree" data-voice="true"></div>
```

The display settings include a Voice toggle when speech is available.
Voice is off by default.

## Keyboard

| Key | Action |
| --- | --- |
| `Tab`, `Shift+Tab` | Move focus through the toolbar, tree, and walk bar |
| `Enter`, `Space` | Activate the focused node. On the current step with one choice, take it |
| Arrow keys | Move focus to a neighbouring node |
| `Home` | Focus the start step |
| `R` | Rotate the tree |
| `+`, `-` | Zoom in or out |
| `0` | Fit the whole tree |
| `Escape` | Close the display settings, the detail card, or fullscreen |

`Escape` does not end a walk. Use **Exit walk** or the toolbar **Exit walk mode** button.

## Screen readers

- The walk bar is a labelled region.
- Each step is announced through a live region.
- The end of a path is announced too.
- Every node has a name made from its text and kind.
- The tree itself uses `role="group"` and a title.

The announcements use `walk.announce` and `walk.finished`. A host can replace those strings with the `messages` option.

## Turn the toolbar off

A small preview may hide the toolbar:

```ts
new RulesAid(host, { text, toolbar: false })
```

Then the reader cannot click Play. Call `tree.play()` from your own button.

## Events

```ts
const offStep = tree.on("walkstep", ({ node, edge, path }) => {
  console.log("now at", node.id, "via", edge?.id, path)
})

const offEnd = tree.on("walkend", ({ node, path }) => {
  console.log("path ended at", node.id, path)
})

offStep()
offEnd()
```

- `walkstep` fires for the first step and for every move.
- `edge` is missing on the first step.
- `walkend` fires when the reader arrives at a step with no choices.

## Preset support

Walk mode needs the preset flag `features.walk`. The `RulesAid` preset sets it.

```ts
const preset = {
  ...rulesAidPreset,
  features: { walk: false },
}
```

With `walk: false`, the Play button is hidden and `play()` does nothing. Read [Generic diagrams](/guide/core) for custom presets.

## Motion

```ts
new RulesAid(host, { text, motion: "reduced" })
```

| Value | Effect |
| --- | --- |
| `auto` | Follow `prefers-reduced-motion` |
| `full` | Keep pans, fades, and the draw-in |
| `reduced` | Keep fades, remove movement |
| `none` | Remove all animation |

The display panel offers the same choices. Read [Layout](/guide/layout) for the other view settings.
