# PQ Gametrees

I am Pandaqi. I have made many frameworks, such as [pq-rulebook](https://github.com/Pandaqi/pq-rulebook/) for displaying nice interactive rulebooks for (board) games.

After making games for 20 years, I've learned by far the best tool for teaching and playing (first-time) games: **decision trees!**

* Any game can be explained by drawing a simple decision tree. ("On your turn, do A or B. If you do A, and X happens, then your turn ends.")
* Even better, when _playing_ a game for the first time, printing a decision tree and giving it to every new player is AMAZING. When in doubt, when overwhelmed, they can literally just follow the tree and take their turn.

So I want to create a framework for doing so.

## GOAL

Write simple syntax to connect rules => Get a beautiful decision tree out of it.

More specifically,

* It can draw these onto web pages.
* It can mount these trees into pq-rulebook pages. (The two should have a nice tight integration that I can then use on my Pandaqi.com website. For example, it should be possible to click a heading/part of the rulebook and automatically visualize this part of the process in the decision tree. As you're reading that rulebook, the tree literally shows you how to walk through it to take a full turn.)
* You can print these trees (PDF, images, export final version)
* You can modify the exact look and behavior of these trees. (Either through that syntax or through UI/settings/configuration on the page.)
* You can interact with them (hover over parts for more info, trace a decision through the tree, click and move, sever connections, create new connections, etcetera)
* You can easily share them, create templates for your favorite games, modify the text file when you find mistakes, etcetera.

In actuality, this is more of a flow chart / graphing system. The core mode, the easiest and fastest one, should be a decision tree for game rulebooks. But it should support many different ways of displaying that tree, modifying it easily, interacting with it, rewriting the text boxes, and so forth.

We're not just looking for functionality. It should be _pretty_. A beautiful visualization that you want to look at and play with. Easy to edit through our text syntax/plain text files (`.gametree` if you want), or by simple enabling the wizard/UI and editing the tree in the page.

(In the future, I probably want to dogfood this framework into other frameworks too. For example, a framework to build "family trees" or "connections" for writers building a world/lore, or an educational framework using the trees to teach processes. The framework should be well set-up for such use cases, but not necessarily support them by default---it's the job of the other framework to _incorporate_ us.)

## TECH STACK

Use `bun` for pretty much everything. We _could_ use something like Preact/Svelte/SolidJS for reusable components and interactivity. That depends on how ambitious or plan ends up being. Simple HTML, CSS, TypeScript. Stay lean, stay small, stay fast.

Dev dependencies: `axe-core` for accessibility, `playwright` or `happy-dom` for testing, `VitePress` for building docs to GitHub Pages.

The system should allow two common builds:

* A _framework_ build, meaning you can import its functionality elsewhere to create your own trees. Your typical NPM/ESM module dist. Default.
  * This is the thing that pq-rulebook / pandaqi.com can simply import to add decision trees into certain rulebooks. (Or just have them as an alternative / collapsible side panel.)
* A _"static site"_ build, meaning it creates a nice little gallery with templates of decision trees FOR ALL THE POPULAR BOARD GAMES (+ my PANDAQI GAMES where it makes sense). People can easily find the one for the game they're playing and view it / print it.
  * I can run this build in CloudFlare Pages and mount this into pandaqi, something like `gametrees.pandaqi.com`, for people to use.

FOR WHEN IT'S DONE: Create a simple workflow that allows me to manually dispatch it, pick a version bump (pathc/minor/major), and then it bumps package.json, builds a GitHub release, and pushes to npm. (See my `pq-midi` repo for such an exact workflow.)

## YOUR TASK

Create a detailed, actionable plan for this entire framework. 

Several milestones, clear step by step work, until it's completely done.

Write a `ROADMAP.md` file that's a table of contents pointing at the milestones, nothing more. The milestones are inside `docs/milestones`, one markdown file each.

Do NOT touch, change, or modify this file.

In doing so, keep a few things in mind.

* Be modular and flexible. The interactive layer should be self-contained and distinct from the drawing layer, the parsing layer has nothing to do with the drawing layer, the gallery build with all templates is distinct and nothing else depends on it existing, and so forth. A framework like this can be clearly cut up into islands, and it should.
* Be lean and simple. Do NOT add any more dependencies. Do NOT pretend this is some high-security operation that needs previews, staging, triple-checks on everything. Do NOT overengineer it and waste time on useless stuff, which includes wasting my time blabbing about copyright of game rules. Move fast, break stuff, get the tiniest possible library (that fulfills all my goals/requirements) made in a day or two.
* Other similar libraries exist. Learn from them, don't reinvent the wheel. The strength of this one---and why I'm making it---is the tight integration with pq-rulebook and my other frameworks later, the focus on using decision trees for GAME RULES (nothing else does this, weirdly enough), and the many templates it will ship for popular games to help people play them. I honestly believe this is HUGE---if we make a pretty gallery and well-marketed page so people find these trees, it will help lots of newcomers or first-time players try new games and understand them better.


DOUBT: Whether it should be called `@pandaqi/pq-gametrees` if it becomes general use. A better name might be `@pandaqi/pq-flowcharts` or `@pandaqi/pq-decisiontrees` or `@pandaqi/pq-ruleflow`. (A "PQ Tree" is an actual computer science term, so let's not call it `pq-trees` and confuse everyone :p)