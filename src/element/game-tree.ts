import { GameTree, type GameTreeOptions } from "../presets/game-tree";
import type { Direction, EdgeStyle, Format } from "../model/types";
import type { ViewKind } from "../interact/types";

export const GAME_TREE_TAG = "pq-gametree";

export const GAME_TREE_ATTRIBUTES = [
  "src",
  "theme",
  "direction",
  "mode",
  "view",
  "height",
  "toolbar",
  "settings",
  "locale",
  "motion",
  "format",
  "rulebook",
];

// Keeps the module importable in Node and Bun; the class is only used after
// defineGameTreeElement runs in a browser.
const ElementBase = (
  typeof HTMLElement === "undefined" ? class {} : HTMLElement
) as typeof HTMLElement;

function readBoolean(element: HTMLElement, name: string, fallback = true): boolean {
  const value = element.getAttribute(name);
  if (value === null) return fallback;
  return value !== "false" && value !== "0" && value !== "off";
}

function inlineText(element: HTMLElement): string | undefined {
  const scripts = element.querySelectorAll<HTMLScriptElement>('script[type="text/plain"]');
  const script = scripts[0];
  if (!script) return undefined;
  return script.textContent ?? "";
}

/**
 * `<pq-gametree>`: attributes become GameTree options, a child
 * `<script type="text/plain">` is inline source, and removal destroys the tree.
 */
export class GameTreeElement extends ElementBase {
  static observedAttributes = GAME_TREE_ATTRIBUTES;

  private instance?: GameTree;
  private loadToken = 0;
  private inlineSource?: string;

  get tree(): GameTree | undefined {
    return this.instance;
  }

  connectedCallback(): void {
    if (this.instance) return;
    // The rulebook adapter is the only owner inside a rulebook. It marks the
    // final mounted content with data-gametree-force.
    if (
      this.closest("#rulebook-content, .rulebook-shell") &&
      !this.hasAttribute("data-gametree-force")
    ) {
      return;
    }
    this.mount();
  }

  disconnectedCallback(): void {
    this.loadToken += 1;
    this.instance?.destroy();
    this.instance = undefined;
    this.removeAttribute("data-pq-mounted");
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (!this.instance || oldValue === newValue) return;
    if (name === "src" || name === "format") {
      this.reload();
      return;
    }
    if (name === "theme" && newValue) this.instance.setTheme(newValue);
    else if (name === "direction" && newValue) this.instance.setDirection(newValue as Direction);
    else if (name === "locale" && newValue) this.instance.setLocale(newValue);
    else if (name === "mode") this.instance.setMode(newValue === "walk" ? "walk" : "read");
    else if (name === "view") this.instance.setView((newValue === "list" ? "list" : "tree") as ViewKind);
    else if (name === "motion" && newValue) {
      this.instance.setSettings({
        motion:
          newValue === "full" || newValue === "reduced" || newValue === "none"
            ? newValue
            : "auto",
      });
    } else if (name === "height") this.instance.setHeight(newValue ?? undefined);
    else if (name === "toolbar") this.instance.setToolbarVisible(readBoolean(this, "toolbar"));
    else if (name === "settings") this.instance.setSettingsVisible(readBoolean(this, "settings"));
    else if (name === "rulebook") this.toggleAttribute("data-gametree-rulebook", newValue !== null);
  }

  /** Plain light-DOM text, read once before the first mount. */
  private lightText(): string | undefined {
    const value = (this.textContent ?? "").trim();
    return value ? value : undefined;
  }

  private mount(): void {
    const text = inlineText(this) ?? this.inlineSource ?? this.lightText();
    if (text !== undefined) this.inlineSource = text;
    const src = this.getAttribute("src") ?? undefined;
    const format = this.getAttribute("format");
    const options: GameTreeOptions = {
      text,
      filename: this.getAttribute("data-filename") ?? src,
      format: format === "outline" || format === "headings" ? (format as Format) : undefined,
      theme: this.getAttribute("theme") ?? undefined,
      direction: (this.getAttribute("direction") as Direction | null) ?? undefined,
      mode: this.getAttribute("mode") === "walk" ? "walk" : "read",
      view: this.getAttribute("view") === "list" ? "list" : "tree",
      motion:
        this.getAttribute("motion") === "full" ||
        this.getAttribute("motion") === "reduced" ||
        this.getAttribute("motion") === "none"
          ? (this.getAttribute("motion") as "full" | "reduced" | "none")
          : "auto",
      locale: this.getAttribute("locale") ?? undefined,
      toolbar: readBoolean(this, "toolbar"),
      settings: readBoolean(this, "settings"),
      height: this.getAttribute("height") ?? undefined,
      title: this.getAttribute("title") ?? undefined,
      settingsKey: src,
      rulebook: this.hasAttribute("rulebook"),
      silentErrors: this.hasAttribute("data-silent-errors"),
    };
    this.instance = new GameTree(this, options);
    this.dataset.pqMounted = "";
    this.setAttribute("data-mounted", "");
    if (src && text === undefined) {
      const token = ++this.loadToken;
      this.setAttribute("aria-busy", "true");
      void this.instance
        .loadSource(src, {
          format: this.getAttribute("format") === "outline" || this.getAttribute("format") === "headings"
            ? (this.getAttribute("format") as Format)
            : undefined,
        })
        .catch((error) => {
          if (token !== this.loadToken) return;
          if (this.hasAttribute("data-silent-errors")) {
            this.instance?.clearError();
            console.error("[pq-gametrees]", error);
          }
        })
        .finally(() => {
          if (token === this.loadToken) this.setAttribute("aria-busy", "false");
        });
    }
  }

  private reload(): void {
    this.loadToken += 1;
    this.instance?.destroy();
    this.instance = undefined;
    this.removeAttribute("data-pq-mounted");
    this.removeAttribute("data-mounted");
    this.mount();
  }
}

/** Register the element once; safe when custom elements are unavailable. */
export function defineGameTreeElement(
  registry: CustomElementRegistry | undefined = (globalThis as { customElements?: CustomElementRegistry })
    .customElements,
): void {
  if (!registry || registry.get(GAME_TREE_TAG)) return;
  registry.define(GAME_TREE_TAG, GameTreeElement);
}
