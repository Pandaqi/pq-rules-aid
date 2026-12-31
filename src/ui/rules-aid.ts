import { RulesAid, type RulesAidOptions } from "./tree";
import { applySite, passedSettings, SITE_SETTINGS, type SiteSettings } from "./site";
import type { Direction, EdgeStyle, Format } from "../model/types";
import type { ViewKind } from "../interact/types";

export const RULES_AID_TAG = "pq-rules-aid";

export const RULES_AID_ATTRIBUTES = [
  "src",
  "theme",
  "direction",
  "mode",
  "view",
  "height",
  "toolbar",
  "settings",
  "voice",
  "locale",
  "motion",
  "format",
  "rulebook",
  "brief",
  "loopbacks",
  "lang",
  "display",
  "sound",
  "fit",
];

// Keeps the module importable in Node and Bun; the class is only used after
// defineRulesAidElement runs in a browser.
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
 * `<pq-rules-aid>`: attributes become RulesAid options, a child
 * `<script type="text/plain">` is inline source, and removal destroys the tree.
 */
export class RulesAidElement extends ElementBase {
  static observedAttributes = RULES_AID_ATTRIBUTES;

  private instance?: RulesAid;
  private loadToken = 0;
  private inlineSource?: string;

  private site: SiteSettings = passedSettings({});
  private heard?: AbortController;
  private drawing = false;

  get tree(): RulesAid | undefined {
    return this.instance;
  }

  get settings(): SiteSettings {
    return { ...this.site };
  }

  /** A change from the site shows at once, on the same tree. */
  update(next: Partial<SiteSettings> & { theme?: string; mode?: string }): void {
    for (const [name, value] of Object.entries(next)) {
      if (value === undefined || value === null) this.removeAttribute(name);
      else this.setAttribute(name, value);
    }
  }

  connectedCallback(): void {
    if (this.instance) return;
    // The rulebook adapter is the only owner inside a rulebook. It marks the
    // final mounted content with data-rules-aid-force.
    if (
      this.closest("#rulebook-content, .rulebook-shell") &&
      !this.hasAttribute("data-rules-aid-force")
    ) {
      return;
    }
    this.mount();
  }

  disconnectedCallback(): void {
    this.loadToken += 1;
    this.heard?.abort();
    this.instance?.destroy();
    this.instance = undefined;
    this.removeAttribute("data-pq-mounted");
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;
    // The tree writes its own language on the element; that is not the site speaking.
    if (name === "lang" && (this.drawing || this.instance?.messages.locale === newValue?.slice(0, 2))) return;
    if ((SITE_SETTINGS as readonly string[]).includes(name)) {
      this.site = passedSettings({ ...this.site, [name]: newValue });
      if (this.instance) applySite(this, this.instance, this.site);
      return;
    }
    if (!this.instance) return;
    if (name === "src" || name === "format") {
      this.reload();
      return;
    }
    if (name === "theme" && newValue) this.instance.setTheme(newValue);
    else if (name === "direction" && newValue) this.instance.setDirection(newValue as Direction);
    else if (name === "locale" && newValue) this.instance.setLocale(newValue);
    else if (name === "mode") this.instance.setMode(newValue === "walk" ? "walk" : "read");
    else if (name === "view") this.instance.setView((newValue === "list" ? "list" : "tree") as ViewKind);
    else if (name === "height") this.instance.setHeight(newValue ?? undefined);
    else if (name === "toolbar") this.instance.setToolbarVisible(readBoolean(this, "toolbar"));
    else if (name === "settings") this.instance.setSettingsVisible(readBoolean(this, "settings"));
    else if (name === "voice") this.instance.setVoice(readBoolean(this, "voice", false));
    else if (name === "rulebook") this.toggleAttribute("data-rules-aid-rulebook", newValue !== null);
    else if (name === "brief") this.instance.setBrief(readBoolean(this, "brief", false));
    else if (name === "loopbacks") {
      this.instance.setSettings({ loopbacks: newValue === "full" ? "full" : "auto" });
    }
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
    const options: RulesAidOptions = {
      src,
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
      locale: this.site.lang ?? this.getAttribute("locale") ?? undefined,
      toolbar: readBoolean(this, "toolbar"),
      settings: readBoolean(this, "settings"),
      voice: this.hasAttribute("voice") ? readBoolean(this, "voice", false) : undefined,
      height: this.getAttribute("height") ?? undefined,
      title: this.getAttribute("title") ?? undefined,
      brief: this.hasAttribute("brief") ? readBoolean(this, "brief", false) : undefined,
      loopbacks:
        this.getAttribute("loopbacks") === "full"
          ? "full"
          : this.getAttribute("loopbacks") === "auto"
            ? "auto"
            : undefined,
      settingsKey: src,
      rulebook: this.hasAttribute("rulebook"),
      silentErrors: this.hasAttribute("data-silent-errors"),
    };
    this.heard?.abort();
    this.heard = new AbortController();
    for (const [from, to] of [["pq:doc", "ready"], ["pq:error", "error"]] as const) {
      this.addEventListener(from, (event) => {
        this.dispatchEvent(new CustomEvent(to, { detail: (event as CustomEvent).detail }));
      }, { once: true, signal: this.heard.signal });
    }
    this.drawing = true;
    this.instance = new RulesAid(this, options);
    applySite(this, this.instance, this.site);
    this.drawing = false;
    this.dataset.pqMounted = "";
    this.setAttribute("data-mounted", "");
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
export function defineRulesAidElement(
  registry: CustomElementRegistry | undefined = (globalThis as { customElements?: CustomElementRegistry })
    .customElements,
): void {
  if (!registry || registry.get(RULES_AID_TAG)) return;
  registry.define(RULES_AID_TAG, RulesAidElement);
}
