import type { PlayTheme } from "./engine/dress-generated.js";

export type { PlayTheme };
export type TreeTheme = string | PlayTheme | false;

const PANDAQI = "pandaqi";
const NEUTRAL = "neutral";
const BUILT_IN = [PANDAQI, "playful"];
const SITE_TOKENS = ["--pq-primary", "--pq-page"];
const UNSTYLED: Record<string, string[]> = {
  "--pq-tree-node-bg": ["", "Canvas"],
  "--pq-tree-ink": ["", "CanvasText"],
};

const PANELS = ".pq-settings, .pq-search, .pq-help-card, .pq-detail";
const MARKS: [string, string][] = [
  ["bar", ".pq-toolbar"],
  ["button", ".pq-toolbar button, .pq-settings button, .pq-search button, .pq-help button, .pq-detail button"],
  ["panel", PANELS],
  ["field", ".pq-settings select, .pq-settings input, .pq-search-input"],
  ["tip", ".pq-status, .pq-detail-note"],
  ["title", ".pq-settings-title, .pq-search-title, .pq-help-title, .pq-detail-title"],
];

interface Host {
  key: unknown;
  off?: () => void;
  observer?: MutationObserver;
}

const HOSTS = new WeakMap<HTMLElement, Host>();
let latest: Promise<void> = Promise.resolve();

export const themeReady = () => latest;

export function themeName(theme: TreeTheme | undefined): string | undefined {
  if (theme === false) return PANDAQI;
  return typeof theme === "object" ? NEUTRAL : theme;
}

function styleOf(element: HTMLElement): CSSStyleDeclaration | undefined {
  const view = element.ownerDocument.defaultView;
  const target = element.isConnected ? element : element.ownerDocument.documentElement;
  return view?.getComputedStyle(target);
}

export function defaultTheme(element: HTMLElement): string {
  if (element.closest(".rulebook-shell, #rulebook-content")) return PANDAQI;
  const styles = [styleOf(element), styleOf(element.ownerDocument.documentElement)];
  const tokened = SITE_TOKENS.some((token) => styles.some((style) => style?.getPropertyValue(token).trim()));
  return tokened ? PANDAQI : NEUTRAL;
}

function ownStyle(element: HTMLElement): boolean {
  const style = styleOf(element);
  return Object.entries(UNSTYLED).some(([token, plain]) => !plain.includes(style?.getPropertyValue(token).trim() ?? ""));
}

function wanted(element: HTMLElement, name: string, chosen: boolean): boolean {
  if (BUILT_IN.includes(name)) return false;
  if (name === NEUTRAL) return chosen || !element.parentElement?.closest("[data-themed]");
  return /\.theme$|\//.test(name) || !ownStyle(element);
}

async function fetchText(element: HTMLElement, path: string): Promise<string | null> {
  try {
    const view = element.ownerDocument.defaultView;
    const response = await (view?.fetch ?? fetch)(path);
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

function mark(element: HTMLElement): () => void {
  const marked = new Set<Element>();
  const apply = () => {
    for (const [thing, selector] of MARKS) {
      for (const node of Array.from(element.querySelectorAll(selector))) {
        node.setAttribute("data-thing", thing);
        marked.add(node);
      }
    }
  };
  apply();
  const Observer = element.ownerDocument.defaultView?.MutationObserver;
  const observer = Observer ? new Observer(apply) : undefined;
  observer?.observe(element, { childList: true, subtree: true });
  return () => {
    observer?.disconnect();
    for (const node of marked) node.removeAttribute("data-thing");
  };
}

function link(element: HTMLElement, href: string): () => void {
  const node = element.ownerDocument.createElement("link");
  node.rel = "stylesheet";
  node.href = href;
  // Inside the tree's own box: a tool on someone's page leaves that page alone.
  element.appendChild(node);
  return () => node.remove();
}

async function put(element: HTMLElement, host: Host, name: string, given: PlayTheme | undefined, base: string): Promise<boolean> {
  const engine = await import("./engine/dress-generated.js");
  const found = given ?? (name === NEUTRAL ? null : await engine.loadTheme(name, base, (path) => fetchText(element, path)));
  if (HOSTS.get(element) !== host) return false;
  if (!found && name !== NEUTRAL) {
    console.warn(`[pq-rules-aid] No theme "${name}"; the tree keeps its CSS.`);
    return false;
  }
  let sheets: readonly string[] = [];
  const before = new Set(element.ownerDocument.head.children);
  const off = engine.wearOn(element, ".pq-tree", (selector) => {
    const dressed = engine.dress(found?.source ?? null, found?.url ?? ((path) => path), selector);
    sheets = dressed.sheets;
    return dressed;
  });
  // The engine puts its style in <head>; it moves into the tree's own box.
  for (const node of Array.from(element.ownerDocument.head.children)) if (!before.has(node)) element.appendChild(node);
  const undo = [off, mark(element), ...sheets.map((href) => link(element, href))];
  host.off = () => undo.forEach((remove) => remove());
  return true;
}

export function undress(element: HTMLElement): void {
  HOSTS.get(element)?.off?.();
  HOSTS.delete(element);
}

export interface Wish {
  name: string;
  chosen: boolean;
  given?: PlayTheme;
  src?: string;
}

export function wear(element: HTMLElement, wish: Wish, redraw: () => void): void {
  const { name, chosen, given, src } = wish;
  if (!wanted(element, name, chosen)) {
    undress(element);
    return;
  }
  const rooted = /^(\/|[a-z][a-z0-9+.-]*:)/i.test(name);
  const base = rooted ? "" : (src?.slice(0, src.lastIndexOf("/") + 1) ?? "");
  const key = given ?? `${base}|${name}`;
  if (HOSTS.get(element)?.key === key) return;
  undress(element);
  const host: Host = { key };
  HOSTS.set(element, host);
  latest = put(element, host, name, given, base).then((worn) => {
    if (!worn) return;
    redraw();
    void element.ownerDocument.fonts?.ready.then(redraw);
  });
}
