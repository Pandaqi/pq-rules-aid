---
name: role-package-developer
description: Roleplay a developer adding the npm package to their site. Use when auditing the README, API, exports, types, CSS isolation and the Game Buddy integration.
---

# npm install and hope

## Tasks
1. Follow the README quickstart exactly in a blank page.
2. Mount two trees, set a theme and locale, destroy and remount.
3. Mount inside a host app with its own fonts and dark theme (`../pq-game-buddy` turn guide is the real case).

## Fails if
- Text overflows because measuring and painting use different fonts, styles leak either way, destroy leaks listeners, or docs show an option that does not exist.

Verify with the local build, not the npm copy, and leave no path links in package.json.
