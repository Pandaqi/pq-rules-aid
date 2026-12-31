/** One call to put a tree on a page, the same way as every other pq tool. */
import { RulesAid, type RulesAidOptions } from "./tree";
import { applySite, passedSettings, SITE_SETTINGS, type SiteSettings } from "./site";

export type { SiteSettings } from "./site";

export interface MountRequest extends Partial<SiteSettings> {
  src?: string;
  text?: string;
  theme?: string;
  mode?: "read" | "walk";
  /** `grow` (default): as tall as the tree. `box` or `window`: fill the room. */
  fit?: "grow" | "window" | "box";
  /** Remember the reader's own settings under this name. Without it nothing is saved. */
  storageKey?: string;
}

export interface Mounted {
  on(event: "ready" | "error", listener: (detail: unknown) => void): () => void;
  update(next: Partial<MountRequest>): void;
  readonly settings: SiteSettings;
  readonly tree: RulesAid;
  destroy(): void;
}

const HEIGHT = { grow: undefined, window: "100vh", box: "100%" } as const;

export function mount(target: HTMLElement, request: MountRequest = {}): Mounted {
  const host = target.ownerDocument.createElement("div");
  target.appendChild(host);
  let settings = passedSettings(request);
  const listeners = new Map<string, Set<(detail: unknown) => void>>();
  const heard = new Map<string, unknown>();
  let destroyed = false;
  const emit = (name: string, detail: unknown) => {
    if (destroyed || heard.has(name)) return;
    heard.set(name, detail);
    for (const listener of listeners.get(name) ?? []) listener(detail);
  };
  // A text is drawn at once; the events wait a turn so the caller can listen first.
  const later = (name: string) => (event: Event) => {
    const detail = (event as CustomEvent).detail;
    void Promise.resolve().then(() => emit(name, detail));
  };
  const abort = new AbortController();
  host.addEventListener("pq:doc", later("ready"), { signal: abort.signal });
  host.addEventListener("pq:error", later("error"), { signal: abort.signal });

  const options: RulesAidOptions = {
    src: request.src,
    text: request.text,
    filename: request.src,
    theme: request.theme,
    mode: request.mode === "walk" ? "walk" : "read",
    locale: settings.lang ?? undefined,
    height: HEIGHT[request.fit ?? "grow"],
    settingsKey: request.storageKey,
    persist: request.storageKey !== undefined,
  };
  const tree = new RulesAid(host, options);
  const apply = () => applySite(host, tree, settings);
  apply();
  host.addEventListener("pq:doc", apply, { signal: abort.signal });

  return {
    tree,
    get settings() {
      return { ...settings };
    },
    on(event, listener) {
      const set = listeners.get(event) ?? new Set();
      listeners.set(event, set.add(listener));
      return () => void set.delete(listener);
    },
    update(next) {
      if (destroyed) return;
      const passed = Object.fromEntries(SITE_SETTINGS.filter((name) => name in next).map((name) => [name, next[name]]));
      settings = passedSettings({ ...settings, ...passed });
      if (next.theme !== undefined) tree.setTheme(next.theme);
      if (next.mode !== undefined) tree.setMode(next.mode);
      if (next.fit !== undefined) tree.setHeight(HEIGHT[next.fit]);
      apply();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      abort.abort();
      tree.destroy();
      host.remove();
    },
  };
}
