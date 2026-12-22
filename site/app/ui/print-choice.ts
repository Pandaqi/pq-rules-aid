/**
 * Printing a game page. The page opens on the short tree, but paper on the table
 * should hold every step, so "Full tree" is preselected and the reader chooses.
 */
import { briefDoc } from "../../../src/model/brief";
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
  let restoreTo: { brief: boolean; direction: Direction } | undefined;

  const counts = (): { full: number; brief: number } => ({
    full: getTree().fullDoc.nodes.length,
    brief: briefDoc(getTree().fullDoc).nodes.length,
  });

  window.addEventListener("beforeprint", () => beforePrint());

  const refresh = (lang: Lang): void => {
    const { full, brief } = counts();
    const label = (count: number): string => t(lang, "game.steps", { count: String(count) });
    for (const node of document.querySelectorAll<HTMLElement>(".detail-count")) {
      const isFull = node.dataset.count
        ? node.dataset.count === "full"
        : !!node.closest("#detail-full");
      node.textContent = label(isFull ? full : brief);
    }
    // Nothing to choose when both versions are the same getTree().
    if (bar) bar.hidden = full === brief;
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
  const prepare = (brief: boolean): void => {
    restoreTo ??= { brief: getTree().isBrief, direction: getTree().direction };
    getTree().setBrief(brief);
    getTree().setDirection(largestType());
    const same = counts().full === counts().brief;
    if (version) {
      version.textContent = same
        ? ""
        : t(currentLang(), brief ? "print.isBrief" : "print.isFull");
    }
  };
  const restore = (): void => {
    if (restoreTo === undefined) return;
    getTree().setBrief(restoreTo.brief);
    getTree().setDirection(restoreTo.direction);
    restoreTo = undefined;
  };

  const print = (brief: boolean): void => {
    prepare(brief);
    getTree().print();
    announce();
  };

  byId<HTMLButtonElement>("print-tree")?.addEventListener("click", () => {
    const { full, brief } = counts();
    if (!dialog?.showModal || full === brief) return print(false);
    refresh(currentLang());
    dialog.returnValue = "";
    dialog.showModal();
  });
  dialog?.addEventListener("close", () => {
    if (dialog.returnValue !== "print") return;
    const choice = dialog.querySelector<HTMLInputElement>("input[name='detail']:checked");
    print(choice?.value === "brief");
  });

  // Ctrl+P skips the dialog, so it gets the same default.
  const beforePrint = (): void => {
    if (restoreTo === undefined) prepare(false);
  };
  window.addEventListener("afterprint", restore);

  return { refresh };
}
