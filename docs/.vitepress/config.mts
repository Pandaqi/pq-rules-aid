import { defineConfig } from "vitepress";

export default defineConfig({
  title: "PQ Gametrees",
  description: "Decision trees and connected diagrams for game rules.",
  base: "/pq-gametrees/",
  srcExclude: ["milestones/**"],
  cleanUrls: true,
  themeConfig: {
    nav: [
      { text: "Guide", link: "/guide/getting-started" },
      { text: "Gallery", link: "https://gametrees.pandaqi.com" },
      { text: "GitHub", link: "https://github.com/Pandaqi/pq-gametrees" },
    ],
    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "Getting started", link: "/guide/getting-started" },
          { text: "Syntax", link: "/guide/syntax" },
          { text: "Layout", link: "/guide/layout" },
          { text: "Themes", link: "/guide/themes" },
          { text: "Media", link: "/guide/media" },
          { text: "Walk mode", link: "/guide/walk" },
          { text: "Print and export", link: "/guide/print" },
          { text: "Editor", link: "/guide/editor" },
          { text: "Rulebook", link: "/guide/rulebook" },
          { text: "Languages", link: "/guide/i18n" },
          { text: "Generic core", link: "/guide/core" },
        ],
      },
      {
        text: "Reference",
        items: [{ text: "API", link: "/reference/api" }],
      },
    ],
    search: { provider: "local" },
    socialLinks: [{ icon: "github", link: "https://github.com/Pandaqi/pq-gametrees" }],
    footer: {
      message: "MIT. Trees are original summaries, not official rules.",
      copyright: "Pandaqi",
    },
  },
});
