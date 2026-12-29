import type { Problem } from "../../core/types.ts";
import { make } from "./dom.ts";
import type { Words } from "./locale.ts";
import { highlight } from "./text/highlight.ts";

export function textPane(doc: Document, words: Words, prefix: string) {
  const shade = make(doc, "pre", { class: "ws-shade", "aria-hidden": "true" });
  const source = make(doc, "textarea", {
    class: "ws-source",
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    "aria-label": words.source,
    "aria-describedby": `${prefix}hint`,
  });
  const hint = make(doc, "p", { class: "ws-hint", id: `${prefix}hint` }, words.hint);
  const element = make(doc, "div", { class: "ws-text" }, make(doc, "div", { class: "ws-code" }, shade, source), hint);
  const drawn: string[] = [];

  function render(text: string, problems: Problem[]) {
    if (source.value !== text) source.value = text;
    const lines = highlight(text.split("\n"));
    while (shade.children.length > lines.length) shade.lastChild!.remove();
    drawn.length = shade.children.length;
    lines.forEach((html, i) => {
      const line = (shade.children[i] as HTMLElement | undefined) ?? shade.appendChild(make(doc, "div", { class: "ws-line" }));
      if (drawn[i] !== html) line.innerHTML = drawn[i] = html;
      const here = problems.filter((p) => p.line === i + 1);
      const level = here.some((p) => p.level === "error") ? "error" : here[0]?.level;
      if (!level) {
        line.removeAttribute("data-note");
        line.removeAttribute("data-level");
        return;
      }
      line.setAttribute("data-note", here.map((p) => p.why).join(". "));
      line.setAttribute("data-level", level);
    });
  }

  function jump(line: number) {
    const lines = source.value.split("\n");
    const start = lines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0);
    source.focus();
    source.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    shade.children[line - 1]?.scrollIntoView?.({ block: "center" });
  }

  return { element, source, render, jump };
}

export function indent(source: HTMLTextAreaElement, back: boolean): void {
  const { value, selectionStart: start, selectionEnd: end } = source;
  const from = value.lastIndexOf("\n", start - 1) + 1;
  if (!back && start === end) {
    source.value = `${value.slice(0, start)}  ${value.slice(end)}`;
    source.setSelectionRange(start + 2, start + 2);
    return;
  }
  const chosen = value.slice(from, end);
  const moved = back ? chosen.replace(/^ {1,2}/gm, "") : chosen.replace(/^/gm, "  ");
  const first = moved.split("\n")[0]!.length - chosen.split("\n")[0]!.length;
  source.value = value.slice(0, from) + moved + value.slice(end);
  source.setSelectionRange(Math.max(from, start + first), end + moved.length - chosen.length);
}
