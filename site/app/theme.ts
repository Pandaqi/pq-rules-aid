/** Light/dark page theme and the tree colour preset. */
import { byId } from "./shared";

const THEME_KEY = "pq-gallery:display";
const TREE_THEME_KEY = "pq-gallery:tree-theme";

export function currentTheme(): "light" | "dark" {
  const stored = document.documentElement.dataset.displayMode;
  return stored === "dark" ? "dark" : "light";
}

const TREE_THEMES = ["playful", "pandaqi", "neutral"];

/** The gallery opens in the colourful theme. A chosen theme is remembered. */
export function currentTreeTheme(): string {
  try {
    const stored = localStorage.getItem(TREE_THEME_KEY) ?? "";
    return TREE_THEMES.includes(stored) ? stored : "playful";
  } catch {
    return "playful";
  }
}

export function applyTheme(mode: "light" | "dark"): void {
  document.documentElement.dataset.displayMode = mode;
  const toggle = byId<HTMLSelectElement>("theme-toggle");
  if (toggle) toggle.value = mode;
}

export function initTheme(): void {
  const toggle = byId<HTMLSelectElement>("theme-toggle");
  applyTheme(currentTheme());
  toggle?.addEventListener("change", () => {
    const next = toggle.value === "dark" ? "dark" : "light";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
  });
}

export function rememberTreeTheme(value: string): void {
  try {
    localStorage.setItem(TREE_THEME_KEY, value);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}
