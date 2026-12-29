import type { Node, Problem } from "../../core/types.ts";
import { make } from "./dom.ts";
import type { Words } from "./locale.ts";

export type Preview = (
  tree: Node,
  element: HTMLElement,
  context: { text: string; problems: Problem[] },
) => void | (() => void) | Promise<void>;

export function previewPane(doc: Document, words: Words, draw: Preview) {
  const place = make(doc, "div", { class: "ws-place" });
  const alert = make(doc, "p", { class: "ws-error", role: "alert", hidden: "" });
  const element = make(doc, "div", { class: "ws-preview" }, alert, place);
  let cleanup: (() => void) | undefined;
  let turn = 0;

  const fail = (error: unknown) => {
    alert.hidden = false;
    alert.textContent = `${words.broken} ${error instanceof Error ? error.message : String(error)}`;
  };

  function clean() {
    const old = cleanup;
    cleanup = undefined;
    try {
      old?.();
    } catch (error) {
      fail(error);
    }
  }

  function render(tree: Node, text: string, problems: Problem[]) {
    const mine = ++turn;
    alert.hidden = true;
    alert.textContent = "";
    try {
      const made = draw(tree, place, { text, problems });
      if (typeof made === "function") cleanup = made;
      else made?.catch((error: unknown) => mine === turn && fail(error));
    } catch (error) {
      fail(error);
    }
  }

  return { element, render, clean };
}
