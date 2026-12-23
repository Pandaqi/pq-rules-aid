/**
 * Printing a game page. The page opens on the short tree, but paper on the table
 * should hold every step, so "Full tree" is preselected and the reader chooses.
 */
import { viewDoc, viewLevels, type ViewLevel } from "../../../src/model/brief";
import type { RulesAid } from "../../../src/entries/index";
import type { Direction } from "../../../src/model/types";
import { t, type Lang } from "../i18n";
import { byId, currentLang } from "../shared";

/**
 * `getTree` is read late on purpose: call this before the tree exists, so the
 * page swaps to the full version before the library sizes it for paper.
 */
export function mountPrint(
  getTree: () => RulesAid,
  announce: () => void,
): { refresh: (lang: Lang) => void } {
  const dialog = byId<HTMLDialogElement>("print-dialog");
  const version = byId("print-version");
  const bar = byId("tree-bar");
  let restoreTo: { detail: ViewLevel; direction: Direction } | undefined;

  const size = (level: ViewLevel): number => viewDoc(getTree().fullDoc, level).nodes.length;
  const levels = (): ViewLevel[] => viewLevels(getTree().fullDoc);

  window.addEventListener("beforeprint", () => beforePrint());

  const refresh = (lang: Lang): void => {
    const offered = levels();
    for (const node of document.querySelectorAll<HTMLElement>(".detail-count")) {
      const level = (node.dataset.count ??
        node.closest("button")?.id.replace("detail-", "")) as ViewLevel;
      node.textContent = t(lang, "game.steps", { count: String(size(level)) });
    }
    for (const node of document.querySelectorAll<HTMLElement>("[data-level]")) {
      node.hidden = !offered.includes(node.dataset.level as ViewLevel);
    }
    // Nothing to choose when there is only the full tree.
    if (bar) bar.hidden = offered.length === 1;
  };

  // Paper is fixed, so pick the orientation that leaves the biggest letters.
  const largestType = (): Direction => {
    const scale = (direction: Direction, page: { w: number; h: number }): number => {
      getTree().setDirection(direction);
      const bounds = getTree().layoutResult?.bounds;
      return bounds ? Math.min(page.w / bounds.w, page.h / bounds.h, 1) : 0;
    };
    // A4 inside its margins, minus the room the page header takes.
    const wide = scale("right", { w: 1047, h: 540 });
    const tall = scale("down", { w: 718, h: 870 });
    return tall > wide ? "down" : "right";
  };

  // Show the chosen version on screen for as long as the print dialog is up.
  const prepare = (level: ViewLevel): void => {
    restoreTo ??= { detail: getTree().detail, direction: getTree().direction };
    getTree().setDetail(level);
    getTree().setDirection(largestType());
    if (version) {
      version.textContent =
        levels().length === 1
          ? ""
          : t(currentLang(), level === "full" ? "print.isFull" : "print.isBrief");
    }
  };
  const restore = (): void => {
    if (restoreTo === undefined) return;
    getTree().setDetail(restoreTo.detail);
    getTree().setDirection(restoreTo.direction);
    restoreTo = undefined;
  };

  const print = (level: ViewLevel): void => {
    prepare(level);
    getTree().print();
    announce();
  };

  byId<HTMLButtonElement>("print-tree")?.addEventListener("click", () => {
    if (!dialog?.showModal || levels().length === 1) return print("full");
    refresh(currentLang());
    dialog.returnValue = "";
    dialog.showModal();
  });
  dialog?.addEventListener("close", () => {
    if (dialog.returnValue !== "print") return;
    const choice = dialog.querySelector<HTMLInputElement>("input[name='detail']:checked");
    print((choice?.value ?? "full") as ViewLevel);
  });

  // Ctrl+P skips the dialog, so it gets the same default.
  const beforePrint = (): void => {
    if (restoreTo === undefined) prepare("full");
  };
  window.addEventListener("afterprint", restore);

  return { refresh };
}
