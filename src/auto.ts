import { GameTree } from "./index";

export interface MountOptions {
  /** Called instead of throwing when one host fails. */
  onError?: (error: unknown, element: HTMLElement) => void;
}

/** pq-rulebook replaces its content on load; only the adapter may mount there. */
const SKIP_INSIDE = "#rulebook-content, .rulebook-shell";

/** Parse every `[data-gametree]` host under `root` into a GameTree. */
export function mountAll(root: ParentNode = document, options: MountOptions = {}): GameTree[] {
  const trees: GameTree[] = [];
  for (const element of root.querySelectorAll<HTMLElement>("[data-gametree]")) {
    if (element.dataset.pqMounted !== undefined) continue;
    if (element.closest(SKIP_INSIDE)) continue;
    try {
      const tree = new GameTree(element, { title: element.dataset.title });
      tree.load(element.textContent ?? "", { filename: element.dataset.gametree });
      element.dataset.pqMounted = "";
      trees.push(tree);
    } catch (error) {
      options.onError?.(error, element);
    }
  }
  return trees;
}

if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mountAll());
  } else {
    mountAll();
  }
}
