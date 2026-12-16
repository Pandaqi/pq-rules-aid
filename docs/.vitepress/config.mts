import { defineConfig } from "vitepress";

export default defineConfig({
  title: "PQ Rules Aid",
  description: "Decision trees and connected diagrams for game rules.",
  base: "/pq-rules-aid/",
  srcExclude: ["milestones/**"],
  vite: {
    server: {
      fs: {
        allow: [".."],
      },
    },
  },
  themeConfig: {
    nav: [
      { text: "Guide", link: "/guide/getting-started" },
      { text: "Syntax", link: "/guide/syntax" },
      { text: "Rulebook", link: "/guide/pandaqi" },
      { text: "API", link: "/reference/api" },
      { text: "Gallery", link: "https://rulesaid.pandaqi.com" },
    ],
    sidebar: [
      {
        text: "Start here",
        items: [
          { text: "Quickstart", link: "/guide/getting-started" },
          { text: "Write a tree", link: "/guide/syntax" },
          { text: "Print and export", link: "/guide/print" },
        ],
      },
      {
        text: "Make it look right",
        items: [
          { text: "Layout", link: "/guide/layout" },
          { text: "Themes", link: "/guide/themes" },
          { text: "Images and icons", link: "/guide/media" },
        ],
      },
      {
        text: "Use it on a page",
        items: [
          { text: "Walk mode", link: "/guide/walk" },
          { text: "Edit in the page", link: "/guide/editor" },
          { text: "Languages", link: "/guide/i18n" },
        ],
      },
      {
        text: "Integrations",
        items: [
          { text: "pq-game-buddy", link: "/guide/game-buddy" },
          { text: "pq-rulebook and pandaqi.com", link: "/guide/pandaqi" },
          { text: "Generic diagrams", link: "/guide/core" },
          { text: "API reference", link: "/reference/api" },
        ],
      },
    ],
    search: { provider: "local" },
    socialLinks: [
      { icon: "github", link: "https://github.com/Pandaqi/pq-rules-aid" },
    ],
    footer: {
      message: "MIT license. Trees are summaries, not official rules.",
      copyright: "Made by Pandaqi",
    },
  },
});
