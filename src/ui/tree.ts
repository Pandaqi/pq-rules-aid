import { Diagram } from "../interact/controller";
import type { DiagramOptions, DiagramPresetLike } from "../interact/controller";
import type { ParseOptions, ParseResult, StringifyOptions } from "../parser";
import { parse, stringify } from "../parser";
import type { Diagnostic, Format, GraphDoc, Shape } from "../model/types";
import { markSequence } from "../model/sequence";
import { translate } from "../i18n/translate";
import { downloadBlob, nameFor } from "../render";
import { readShare } from "../core/share";

type Preset = DiagramPresetLike & { kinds?: Record<string, { shape: Shape }> };

export const rulesAidPreset: Preset = {
  id: "rules-aid",
  name: "Ruletree",
  defaults: {
    direction: "down",
    edgeStyle: "curve",
    arrow: "end",
    loopbacks: "auto",
  },
  kinds: {
    action: { shape: "rounded" },
    decision: { shape: "rounded" },
    end: { shape: "pill" },
  },
  features: { walk: true, editor: true },
  shapeFor(kind: string): Shape {
    return this.kinds?.[kind]?.shape ?? "rounded";
  },
};

export interface RulesAidOptions extends Omit<DiagramOptions, "preset"> {
  /** Inline source text. Mounts without a network request. */
  text?: string;
  /** Source URL. Loaded after the first render. */
  src?: string;
  /** File name used for format inference. */
  filename?: string;
  /** Overrides the front matter and the extension. */
  format?: Format;
  /** Marks the tree for the pq-rulebook adapter. */
  rulebook?: boolean;
}

type LoadOptions = ParseOptions & { source?: boolean };

const LOCALIZED_FILE = /^(.*)\.([a-z]{2}(?:-[a-z]{2,8})?)(\.(?:ruletree|rulesaid)(?:\.md)?)([?#].*)?$/i;

/** `trees/turn.en.ruletree` -> `trees/turn.ruletree`. */
export function baseSource(src: string): string | undefined {
  const match = src.match(LOCALIZED_FILE);
  return match ? `${match[1]}${match[3]}${match[4] ?? ""}` : undefined;
}

/** The language segment of a file name, if it has one. */
export function localeOfSource(src: string): string | undefined {
  return src.match(LOCALIZED_FILE)?.[2].toLowerCase();
}

/**
 * `trees/turn.ruletree` + `nl` -> `trees/turn.nl.ruletree`.
 * `trees/turn.en.ruletree` + `nl` -> `trees/turn.nl.ruletree`.
 */
export function localizedSource(src: string, locale: string): string | undefined {
  const code = locale.split("-")[0].toLowerCase();
  if (!code) return undefined;
  const match = src.match(LOCALIZED_FILE);
  if (match) {
    if (match[2].toLowerCase() === code) return src;
    return `${match[1]}.${code}${match[3]}${match[4] ?? ""}`;
  }
  if (code === "en") return src;
  if (/\.(?:ruletree|rulesaid)(?:\.md)?(?:[?#].*)?$/i.test(src)) {
    return src.replace(/\.(ruletree|rulesaid)/i, `.${code}.$1`);
  }
  return undefined;
}

function announce(element: HTMLElement, name: string, detail: unknown): void {
  const Event = element.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
  element.dispatchEvent(new Event(name, { detail }));
}

export function looksLikeSource(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("\n")) return false;
  if (/^(https?:)?\/\//i.test(trimmed)) return true;
  if (/^\.\.?\//.test(trimmed) || trimmed.startsWith("/")) return true;
  return /\.(ruletree|rulesaid|md|markdown|txt|text)(?:[?#].*)?$/i.test(trimmed);
}

/**
 * The game preset: a Diagram with rules-aid defaults and the `.ruletree`
 * parser. Walk mode is enabled by the preset flag.
 */
export class RulesAid extends Diagram {
  static readonly preset = rulesAidPreset;

  private readonly texts?: Record<string, string>;
  private readonly filename?: string;
  private readonly silentErrors: boolean;
  private source?: string;
  private sourceLocale?: string;
  private localeToken = 0;
  private editing = false;

  constructor(element: HTMLElement, options: RulesAidOptions = {}) {
    super(element, {
      ...options,
      locale: options.locale,
      preset: rulesAidPreset,
      settingsKey: options.settingsKey ?? options.src,
    });
    // The controller has resolved the host option, the document, the page and
    // the browser language by now. The tree text follows that same choice.
    const locale = this.messages.locale;
    const entryText =
      options.texts?.[locale] ?? options.texts?.[locale.split("-")[0].toLowerCase()];
    this.texts = options.texts;
    this.filename = options.filename ?? options.src;
    this.silentErrors = options.silentErrors === true;
    this.source = options.src;
    this.sourceLocale = options.src ? (localeOfSource(options.src) ?? "en") : undefined;
    if (options.rulebook) element.setAttribute("data-rules-aid-rulebook", "");
    const view = element.ownerDocument.defaultView;
    const shared = view ? readShare(view.location.hash) : undefined;
    if (shared !== undefined) {
      element.setAttribute("data-shared", "");
      this.setText(shared, { filename: options.filename, format: options.format });
      this.showNotice(translate(this.messages, "share.loaded"), {
        label: translate(this.messages, "share.download"),
        onClick: () => {
          const extension = this.doc.format === "headings" ? ".ruletree.md" : ".ruletree";
          downloadBlob(
            new Blob([shared], { type: "text/plain;charset=utf-8" }),
            `${nameFor(this.doc.meta.title ?? "tree")}${extension}`,
          );
        },
      });
    } else if (entryText !== undefined) {
      // A `texts` entry wins over `src`, as the language guide says.
      this.setText(entryText, { filename: options.filename, format: options.format });
    } else if (options.src) {
      const initial = this.messages.locale;
      if (initial && initial.split("-")[0].toLowerCase() !== "en") {
        // The base text can paint first; the language file follows.
        if (options.text !== undefined) {
          this.setText(options.text, { filename: options.filename, format: options.format });
        }
        void this.loadLocalized(options.src, initial).catch(() => undefined);
      } else if (options.text !== undefined) {
        this.setText(options.text, { filename: options.filename, format: options.format });
      } else {
        void this.loadSource(options.src).catch(() => undefined);
      }
    } else if (options.text !== undefined) {
      this.setText(options.text, { filename: options.filename, format: options.format });
    }
    if (options.view === "list") this.setView("list");
  }

  /**
   * In edit mode, show the literal graph. The author must see a line they
   * draw, even when it looks like a start shortcut in read mode.
   */
  setEditing(editing: boolean): void {
    if (this.editing === editing) return;
    this.editing = editing;
    // The full document: a short view must never replace it.
    if (!editing) super.setDoc(markSequence(this.getDoc()), []);
  }

  /** A ruletree hides start shortcuts that repeat a later step. */
  override setDoc(doc: GraphDoc, diagnostics: Diagnostic[] = [], keepView = false): void {
    super.setDoc(this.editing ? doc : markSequence(doc), diagnostics, keepView);
  }

  /** Parse text and make it the current document. Diagnostics are kept, not thrown. */
  setText(text: string, options: ParseOptions = {}): ParseResult {
    this.clearError();
    const result = parse(text, options);
    this.setDoc(result.doc, result.diagnostics);
    return result;
  }

  /** A locale variant is the same turn in another language. Keep the reader's place. */
  private setTextKeepingView(text: string, options: ParseOptions = {}): ParseResult {
    const view = this.captureView();
    const result = this.setText(text, options);
    if (view) this.restoreView(view);
    return result;
  }

  /** Kept as the M3 text-loading method. A URL can be loaded with `loadSource`. */
  load(text: string, options?: ParseOptions & { source?: false }): ParseResult;
  load(source: string, options: ParseOptions & { source: true }): Promise<ParseResult>;
  load(source: string, options: LoadOptions = {}): ParseResult | Promise<ParseResult> {
    if (options.source === true || (options.source !== false && looksLikeSource(source))) {
      return this.loadSource(source, options);
    }
    return this.setText(source, options);
  }

  /** Fetch a `.ruletree` file and parse it. Errors are shown inline and rethrown. */
  async loadSource(src: string, options: ParseOptions = {}): Promise<ParseResult> {
    this.source = src;
    this.clearError();
    this.element.setAttribute("aria-busy", "true");
    try {
      const view = this.element.ownerDocument.defaultView;
      const fetcher = view?.fetch ?? (globalThis as { fetch?: typeof fetch }).fetch;
      if (!fetcher) throw new Error("Fetch is not available.");
      const response = await fetcher(src);
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`.trim());
      }
      const text = await response.text();
      this.element.setAttribute("aria-busy", "false");
      return this.setText(text, { ...options, filename: options.filename ?? src });
    } catch (error) {
      this.element.setAttribute("aria-busy", "false");
      const message = translate(this.messages, "error.fetch", { url: src });
      if (this.silentErrors) console.error("[pq-rules-aid]", error);
      else this.showError(message);
      announce(this.element, "pq:error", { message });
      throw error;
    }
  }

  /**
   * Switch the tree text with the interface. A `texts` entry wins. A `src`
   * file is loaded as `name.<locale>.ruletree`, with the base file as fallback.
   */
  protected override onLocaleChange(locale: string): void {
    const code = locale.split("-")[0].toLowerCase();
    const text = this.texts?.[locale] ?? this.texts?.[code];
    if (text !== undefined) {
      this.setTextKeepingView(text, { filename: this.filename });
      return;
    }
    if (this.source && code !== (this.sourceLocale ?? "en")) {
      void this.loadLocalized(this.source, code).catch(() => undefined);
    }
  }

  private async loadLocalized(source: string, locale: string): Promise<ParseResult> {
    const token = ++this.localeToken;
    const localized = localizedSource(source, locale);
    const view = this.element.ownerDocument.defaultView;
    const fetcher = view?.fetch ?? (globalThis as { fetch?: typeof fetch }).fetch;
    if (!localized || !fetcher) return this.setTextKeepingView(this.toText(), {});
    const candidates = [localized, baseSource(source), source].filter(
      (url, index, all): url is string => !!url && all.indexOf(url) === index,
    );
    const read = async (url: string): Promise<string> => {
      const response = await fetcher(url);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`.trim());
      return response.text();
    };
    let lastError: unknown;
    for (const url of candidates) {
      try {
        const text = await read(url);
        if (token !== this.localeToken) return this.setTextKeepingView(this.toText(), {});
        this.sourceLocale =
          url === localized ? locale : (localeOfSource(url) ?? "en");
        return this.setTextKeepingView(text, { filename: url });
      } catch (error) {
        lastError = error;
      }
    }
    if (token !== this.localeToken) return this.setTextKeepingView(this.toText(), {});
    // No translation and no base: report the original source, not the variant.
    const message = translate(this.messages, "error.fetch", { url: source });
    if (this.silentErrors) console.error("[pq-rules-aid]", lastError);
    else this.showError(message);
    throw lastError;
  }

  /** Canonical text for the current document. The short view never exports. */
  toText(options: StringifyOptions = {}): string {
    return stringify(this.fullDoc, options);
  }

  static parse(text: string, options: ParseOptions = {}): ParseResult {
    return parse(text, options);
  }

  static stringify(doc: GraphDoc, options: StringifyOptions = {}): string {
    return stringify(doc, options);
  }
}
