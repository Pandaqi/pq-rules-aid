# Roadmap

## Status

All ten milestones are implemented and checked in this repository.

- Typecheck, unit tests, the package build, the gallery build and the docs build pass.
- The Playwright suite covers smoke, interaction, editor, print, gallery and the three generality demos.
- The gallery has 102 trees for 100 distinct games.
- All 102 trees exist in all 14 interface languages.
- The gallery uses real cover images with a tree banner fallback. It also has a feedback dialog for reports and game requests.
- Walk mode supports optional voice callouts with the Web Speech API.
- Every template was read in this pass. The bulk-written trees had the most corrections.
- The public docs have a practical quickstart first, live mounted tree examples and fresh screenshots.
- `docs/guide/pandaqi.md` explains the pq-rulebook setup for pandaqi.com.

Still manual, because they need accounts or a live site:

- Publish the package to npm with the release workflow.
- Deploy the gallery to Cloudflare Pages and set `rulesaid.pandaqi.com`.
- Enable GitHub Pages for the docs workflow.
- Add the pandaqi.com loader change and test one real rulebook page.

1. [Foundations](docs/milestones/00-foundations.md)
2. [Format, model and parser](docs/milestones/01-format-parser.md)
3. [Layout](docs/milestones/02-layout.md)
4. [Renderer and themes](docs/milestones/03-renderer.md)
5. [Interaction](docs/milestones/04-interaction.md)
6. [Rulebook and page integration](docs/milestones/05-integration.md)
7. [Editor and sharing](docs/milestones/06-editor.md)
8. [Gallery and templates](docs/milestones/07-gallery.md)
9. [Generality proof](docs/milestones/08-generality.md)
10. [Docs, release and launch](docs/milestones/09-release.md)

## The tree backlog: 100 trees

The backlog is done. The gallery has 102 trees for 100 distinct games.

- Every game in the Game Buddy catalogue. See <https://buddy.pandaqi.com/templates.json>. It has 86 templates in December 2026, including 20 Pandaqi games.
- Extra Pandaqi games, such as The Game of Happiness.
- Classic games outside the catalogue, such as Agricola, Puerto Rico, Jaipur and Root.

Each tree is a one-turn or one-round summary. The game page links its rules source. The trees are written from those sources, not copied. Corrections are welcome. These trees are summaries, not official rules.

The old strict-separation toggle is gone. Clean line separation is now the default. It needs no setting.

## Personal To-Do

_To AI agents: These are my personal notes. Do not read, use, edit, remove, in any way._

### Next Prompt

* It seems we only matched interface with pq-game-buddy's languages, but not the actual trees. Those should all be available in all those languages too.
  * Make sure it's all as cheap as possible. Lazy-loaded, can be excluded from build, only load the one language you need, etcetera.
* Do we already have voice support? The system should be able to call out your current state/decisions (using web audio API/built-in voice) if people want, in the most succinct and practical way, so they don't even have to read anything.
* Make all templates for existing games use the real cover image when displaying that game in gallery/lists/navigation/etc. Do NOT install those files within the project. Simply link to the best one, probably boardgamegeek. If this doesn't exist or returns an error, use the old banner (which is just a snapshot/draw of the real decision tree).
  * Also show this image on the page with the tree itself, to instantly remind a user of what game they're looking at.
* Improve the docs/README.
  * Remove ALL semicolons and em dashes.
  * Rewrite ALL long sentences or long paragraphs. Bullet point lists, simple sentences, no word vomit.
  * Change the README to just the short introduction/explanation, the quick start most people need, and then a table/list of links to all other relevant files. Prevent duplicate information. The README is NOT for explaining stuff like our architecture guidelines or technical milestone decisions or such shit.
  * Refresh any screenshots in README and elsewhere in docs, to make sure they're up to date. Add more images where it makes sense. Did we already add actual live trees mounted into the docs to immediately give examples and experiment? We should.
* Make sure the new pandaqi URL is `rulesaid.pandaqi.com`
* Make sure our code architecture and structure abides by our rules. (No code file over 500 lines, no level over 12 folders/files. Fix any issues with a clean, smart, intuitive, 50/50 split into modules, not by shaving off some lines here and there to barely reach the target.) 
* Add an easy way for people using the gallery to report issues, mistranslations, games they want, etcetera. (Most people will not come at this through GitHub and/or know how to use that. While user feedback is crucial in perfecting a system like this.)
