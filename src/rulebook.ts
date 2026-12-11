import { GameTree } from "./index";
import type { GameTreeOptions } from "./index";

export interface RulebookMountOptions extends GameTreeOptions {
  /** pq-rulebook content root. */
  contentSelector?: string;
}

/**
 * Mount every `[data-gametree]` inside a pq-rulebook page.
 *
 * M5 calls this from `loadRulebook({ onReady })` so the trees are parsed after
 * the rulebook has replaced its source content.
 */
export function mountRulebookTrees(
  root: ParentNode = document,
  options: RulebookMountOptions = {},
): GameTree[] {
  const { contentSelector = "#rulebook-content", ...treeOptions } = options;
  const content = root.querySelector(contentSelector) ?? root;
  const trees: GameTree[] = [];
  for (const element of content.querySelectorAll<HTMLElement>("[data-gametree]")) {
    if (element.dataset.pqMounted !== undefined) continue;
    const tree = new GameTree(element, {
      ...treeOptions,
      title: element.dataset.title ?? treeOptions.title,
    });
    tree.load(element.textContent ?? "", { filename: element.dataset.gametree });
    element.dataset.pqMounted = "";
    trees.push(tree);
  }
  return trees;
}
