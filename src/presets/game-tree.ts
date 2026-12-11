import type { DiagramOptions, Preset } from "../core";
import { Diagram } from "../core";
import type { ParseOptions, ParseResult, StringifyOptions } from "../parser";
import { parse, stringify } from "../parser";
import type { Format, GraphDoc, Shape } from "../model/types";
import { translate } from "../i18n/translate";
import { downloadBlob, nameFor } from "../render";
import { readShare } from "../share";

export const gameTreePreset: Preset = {
  id: "game-tree",
  name: "Game tree",
  defaults: { theme: "pandaqi", direction: "down", edgeStyle: "curve", arrow: "end" },
  kinds: {
    action: { shape: "rounded" },
    decision: { shape: "chamfer" },
    end: { shape: "pill" },
  },
  features: { walk: true, editor: true },
  shapeFor(kind: string): Shape {
    return this.kinds?.[kind]?.shape ?? "rounded";
  },
};

export interface GameTreeOptions extends Omit<DiagramOptions, "preset"> {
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

function looksLikeSource(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("\n")) return false;
  if (/^(https?:)?\/\//i.test(trimmed)) return true;
  if (/^\.\.?\//.test(trimmed) || trimmed.startsWith("/")) return true;
  return /\.(gametree|md)(?:[?#].*)?$/i.test(trimmed);
}

/**
 * The game preset: a Diagram with game-tree defaults and the `.gametree`
 * parser. Walk mode is enabled by the preset flag.
 */
export class GameTree extends Diagram {
  static readonly preset = gameTreePreset;

  constructor(element: HTMLElement, options: GameTreeOptions = {}) {
    super(element, {
      ...options,
      preset: gameTreePreset,
      settingsKey: options.settingsKey ?? options.src,
    });
    if (options.rulebook) element.setAttribute("data-gametree-rulebook", "");
    const view = element.ownerDocument.defaultView;
    const shared = view ? readShare(view.location.hash) : undefined;
    if (shared !== undefined) {
      element.setAttribute("data-shared", "");
      this.setText(shared, { filename: options.filename, format: options.format });
      this.showNotice(translate(this.messages, "share.loaded"), {
        label: translate(this.messages, "share.download"),
        onClick: () => {
          const extension = this.doc.format === "headings" ? ".gametree.md" : ".gametree";
          downloadBlob(
            new Blob([shared], { type: "text/plain;charset=utf-8" }),
            `${nameFor(this.doc.meta.title ?? "tree")}${extension}`,
          );
        },
      });
    } else if (options.text !== undefined) {
      this.setText(options.text, {
        filename: options.filename,
        format: options.format,
      });
    } else if (options.src) {
      void this.loadSource(options.src).catch(() => undefined);
    }
    if (options.view === "list") this.setView("list");
  }

  /** Parse text and make it the current document. Diagnostics are kept, not thrown. */
  setText(text: string, options: ParseOptions = {}): ParseResult {
    this.clearError();
    const result = parse(text, options);
    this.setDoc(result.doc, result.diagnostics);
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

  /** Fetch a `.gametree` file and parse it. Errors are shown inline and rethrown. */
  async loadSource(src: string, options: ParseOptions = {}): Promise<ParseResult> {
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
      this.showError(message);
      throw error;
    }
  }

  /** Canonical text for the current document. */
  toText(options: StringifyOptions = {}): string {
    return stringify(this.doc, options);
  }

  static parse(text: string, options: ParseOptions = {}): ParseResult {
    return parse(text, options);
  }

  static stringify(doc: GraphDoc, options: StringifyOptions = {}): string {
    return stringify(doc, options);
  }
}
