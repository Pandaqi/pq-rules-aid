import { parse } from "../../core/parse.ts";
import type { Node, Part, Problem, Schema } from "../../core/types.ts";
import { button, make } from "./dom.ts";
import { download, fileName, readCopy, writeCopy } from "./files.ts";
import { act, change } from "./form/actions.ts";
import { form, type FormState } from "./form/form.ts";
import { morph } from "./form/morph.ts";
import { words as wordsFor } from "./locale.ts";
import { previewPane, type Preview } from "./preview.ts";
import { style } from "./style.ts";
import { fixLine } from "./text/fixes.ts";
import { emptyHistory, push, step } from "./text/history.ts";
import { indent, textPane } from "./textpane.ts";

export type { Preview };

export interface EditorOptions {
  schema: Schema;
  text: string;
  preview?: Preview;
  storageKey?: string;
  check?: (tree: Node, text: string) => Problem[];
  example?: string;
  language?: string;
}

export interface Editor {
  update(text: string): void;
  text(): string;
  on(event: "change" | "save", listener: (text: string) => void): () => void;
  destroy(): void;
}

const WAIT = 200;
const TYPING = 1000;

const bare = (part: Part): Part => ({
  ...part,
  check: undefined,
  expand: undefined,
  ...(part.kinds && { kinds: bareAll(part.kinds) }),
  ...(part.inside && { inside: bare(part.inside) }),
});
const bareAll = (parts: Record<string, Part>) =>
  Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, bare(part)]));

const clean = (text: string) => text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

function changedUntil(before: string, after: string): number {
  let tail = 0;
  while (tail < Math.min(before.length, after.length) && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  let head = 0;
  while (head < after.length - tail && before[head] === after[head]) head++;
  return Math.max(head, after.length - tail);
}

let mounted = 0;

export function mountEditor(element: HTMLElement, options: EditorOptions): Editor {
  const doc = element.ownerDocument;
  const view = doc.defaultView as Window & typeof globalThis;
  const { schema, storageKey } = options;
  const language = options.language ?? element.closest("[lang]")?.getAttribute("lang") ?? "en";
  const words = wordsFor(language);
  const prefix = `ws${++mounted}-`;
  const controller = new view.AbortController();
  const signal = controller.signal;
  const plain: Schema = { ...schema, parts: bareAll(schema.parts) };
  const listeners = { change: new Set<(text: string) => void>(), save: new Set<(text: string) => void>() };
  const log = emptyHistory();
  const added = new Set<string>();
  const example = clean(options.example ?? options.text);
  let text = clean(options.text);
  let tree: Node;
  let problems: Problem[] = [];
  let typed = -Infinity;
  let timer: number | undefined;
  let later: (() => void) | undefined;
  let escaped = false;
  let dead = false;
  let copy = storageKey ? readCopy(doc, storageKey) : undefined;

  const tool = (act: string, label: string) => button(doc, label, { "data-act": act });
  const bar = make(doc, "div", { class: "ws-bar", role: "toolbar", "aria-label": words.toolbar },
    tool("new", words.new), tool("example", words.example), tool("open", words.open), tool("save", words.save),
    make(doc, "span"), tool("undo", words.undo), tool("redo", words.redo));
  const file = make(doc, "input", { type: "file", accept: schema.extensions.join(","), hidden: "" });
  const notice = make(doc, "div", { class: "ws-notice", role: "status" });
  const pane = textPane(doc, words, prefix);
  const holder = make(doc, "div");
  const shown = options.preview && previewPane(doc, words, options.preview);
  const names = shown ? (["text", "form", "preview"] as const) : (["text", "form"] as const);
  const tabs = make(doc, "div", { class: "ws-tabs", role: "tablist", "aria-label": words.views },
    ...names.map((name) => button(doc, words[name], { role: "tab", "data-tab": name, id: `${prefix}tab-${name}`, "aria-controls": `${prefix}${name}` })));
  const contents = { text: pane.element, form: holder, preview: shown?.element };
  const panels = make(doc, "div", { class: "ws-panels", ...(shown && { "data-preview": "" }) },
    ...names.map((name) => make(doc, "section", { class: "ws-panel", role: "tabpanel", "data-panel": name, id: `${prefix}${name}`, "aria-labelledby": `${prefix}tab-${name}` }, contents[name]!)));
  const count = make(doc, "h2", { "aria-live": "polite" });
  const list = make(doc, "ul");
  const root = make(doc, "div", { class: "ws-editor" }, make(doc, "style", {}, style), bar, file, notice, tabs, panels,
    make(doc, "div", { class: "ws-problems" }, count, list));
  element.append(root);

  const state = (): FormState => ({ doc, words, language, prefix, lines: text.split("\n"), tree, schema: plain, problems, added });

  function show(tab: string, focus = false) {
    root.setAttribute("data-tab", tab);
    for (const item of tabs.querySelectorAll<HTMLElement>("[role=tab]")) {
      const here = item.dataset.tab === tab;
      item.setAttribute("aria-selected", `${here}`);
      item.tabIndex = here ? 0 : -1;
      if (here && focus) item.focus();
    }
  }

  function find(): Problem[] {
    const full = parse(text, schema);
    if (!options.check) return full.problems;
    try {
      return [...full.problems, ...options.check(full.tree, text)].sort((a, b) => a.line - b.line);
    } catch (error) {
      return [...full.problems, { line: 1, level: "warning", why: "check failed", fix: String(error) }];
    }
  }

  function listProblems() {
    const lines = text.split("\n");
    count.textContent = problems.length ? `${words.problems}: ${problems.length}` : words.none;
    list.replaceChildren(...problems.map((p) => {
      const item = make(doc, "li", { "data-level": p.level },
        button(doc, `${words.line} ${p.line}, ${words[p.level]}: ${p.why}. ${p.fix}`, { "data-act": "jump", "data-line": `${p.line}` }));
      const fixed = fixLine(p, lines[p.line - 1] ?? "");
      if (fixed) item.append(button(doc, `${words.fix} "${fixed.word}"`, { "data-act": "fix", "data-line": `${p.line}`, "data-why": p.why }));
      return item;
    }));
  }

  function settle() {
    view.clearTimeout(timer);
    timer = undefined;
    const run = later;
    later = undefined;
    run?.();
  }

  function keep() {
    if (storageKey && log.past.length) writeCopy(doc, storageKey, text);
  }

  function after(soon: boolean) {
    view.clearTimeout(timer);
    later = () => {
      if (!soon) drawForm();
      shown?.render(parse(text, schema).tree, text, problems);
      keep();
    };
    if (soon) return settle();
    timer = view.setTimeout(settle, WAIT);
  }

  const drawForm = () => morph(holder, make(doc, "div", {}, form(state())));

  function refresh(soon: boolean) {
    tree = parse(text, plain).tree;
    problems = find();
    pane.render(text, problems);
    if (soon) drawForm();
    listProblems();
    bar.querySelector("[data-act=undo]")!.setAttribute("aria-disabled", `${!log.past.length}`);
    bar.querySelector("[data-act=redo]")!.setAttribute("aria-disabled", `${!log.future.length}`);
    after(soon);
  }

  function set(next: string, soon: boolean) {
    text = next;
    refresh(soon);
    for (const listener of listeners.change) listener(text);
  }

  function apply(next: string | undefined, typing = false, stamp = 0) {
    if (dead || next === undefined) return;
    const value = clean(next);
    if (value === text) return refresh(true);
    if (!typing || stamp - typed > TYPING || !log.past.length) push(log, text);
    typed = typing ? stamp : -Infinity;
    set(value, !typing);
  }

  function travel(back: boolean) {
    const found = step(log, text, back);
    if (found === undefined) return;
    typed = -Infinity;
    const at = changedUntil(text, found);
    set(found, true);
    if (doc.activeElement === pane.source) pane.source.setSelectionRange(at, at);
  }

  const reach = (...selectors: string[]) =>
    selectors.map((selector) => holder.querySelector<HTMLElement>(selector)).find(Boolean)?.focus();

  function offer() {
    if (copy === undefined || copy === text) return;
    notice.replaceChildren(words.copy, tool("restore", words.restore), tool("discard", words.discard));
  }

  const actions: Record<string, (target: HTMLElement) => void> = {
    new: () => apply(""),
    example: () => apply(example),
    open: () => file.click(),
    save: () => {
      download(doc, fileName(tree.name, schema.extensions[0]!), text);
      for (const listener of listeners.save) listener(text);
    },
    undo: () => travel(true),
    redo: () => travel(false),
    restore: () => {
      apply(copy);
      copy = undefined;
      notice.replaceChildren();
    },
    discard: () => {
      copy = undefined;
      notice.replaceChildren();
    },
    jump: (target) => {
      show("text");
      pane.jump(Number(target.dataset.line));
    },
    fix: (target) => {
      const lines = text.split("\n");
      const at = Number(target.dataset.line) - 1;
      const problem = problems.find((p) => p.line === at + 1 && p.why === target.dataset.why);
      const fixed = problem && fixLine(problem, lines[at]!);
      if (fixed) lines[at] = fixed.line;
      apply(lines.join("\n"));
    },
    item: (target) => apply(act(state(), "item", target.dataset.path!)?.join("\n")),
    remove: (target) => {
      const path = target.dataset.path!;
      const parent = path.slice(0, Math.max(0, path.lastIndexOf(".")));
      apply(act(state(), "remove", path)?.join("\n"));
      reach(`[data-act=item][data-path="${parent}"]`, "input, textarea");
    },
  };

  const inside = (event: Event) => !!shown?.element.contains(event.target as HTMLElement);

  root.addEventListener("click", (event) => {
    if (inside(event)) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>("button");
    if (!target || target.getAttribute("aria-disabled") === "true") return;
    if (target.dataset.tab) return show(target.dataset.tab);
    actions[target.dataset.act!]?.(target);
  }, { signal });

  root.addEventListener("change", (event) => {
    const target = event.target as HTMLInputElement;
    if (event.target === file || event.target === pane.source || inside(event)) return;
    const { add } = target.dataset;
    const chosen = target.value;
    apply(change(state(), target)?.join("\n"));
    if (add !== undefined) reach(`[data-field="${add}:${chosen}"]`);
    if (target.classList.contains("ws-add")) target.value = "";
  }, { signal });

  pane.source.addEventListener("input", (event) => {
    escaped = false;
    apply(pane.source.value, true, event.timeStamp);
  }, { signal });
  pane.source.addEventListener("blur", () => (escaped = false), { signal });
  pane.source.addEventListener("beforeinput", (event) => {
    const type = (event as InputEvent).inputType;
    if (type !== "historyUndo" && type !== "historyRedo") return;
    event.preventDefault();
    travel(type === "historyUndo");
  }, { signal });
  pane.source.addEventListener("keydown", (event) => {
    if (event.key === "Escape") escaped = true;
    if (event.key !== "Tab") return;
    if (escaped) return void (escaped = false);
    event.preventDefault();
    indent(pane.source, event.shiftKey);
    apply(pane.source.value);
  }, { signal });

  root.addEventListener("keydown", (event) => {
    if (!inside(event) && !event.ctrlKey && !event.metaKey) event.stopPropagation();
  }, { signal });

  root.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (!(event.ctrlKey || event.metaKey) || (key !== "z" && key !== "y") || inside(event)) return;
    const target = event.target as HTMLInputElement;
    if (target.dataset.value !== undefined && target.value !== target.dataset.value) return;
    event.preventDefault();
    travel(key === "z" && !event.shiftKey);
  }, { signal });

  tabs.addEventListener("keydown", (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const at = names.findIndex((name) => name === root.getAttribute("data-tab"));
    show(names[(at + move + names.length) % names.length]!, true);
  }, { signal });

  file.addEventListener("change", () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    file.value = "";
    chosen.text().then(
      (content) => apply(content),
      () => !dead && notice.replaceChildren(words.unreadable),
    );
  }, { signal });

  show("text");
  refresh(true);
  offer();

  return {
    update: (next) => apply(next),
    text: () => text,
    on: (event, listener) => {
      listeners[event].add(listener);
      return () => void listeners[event].delete(listener);
    },
    destroy: () => {
      if (dead) return;
      dead = true;
      if (later) keep();
      view.clearTimeout(timer);
      later = undefined;
      controller.abort();
      shown?.clean();
      listeners.change.clear();
      listeners.save.clear();
      root.remove();
    },
  };
}
