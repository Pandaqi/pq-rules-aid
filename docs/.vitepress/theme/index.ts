import DefaultTheme from "vitepress/theme"
import type { Theme } from "vitepress"
import LiveTree from "./LiveTree.vue"

const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("LiveTree", LiveTree)
  },
}

export default theme
