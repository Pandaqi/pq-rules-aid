import type { DiagramOptions, Preset } from "../core";
import { Diagram } from "../core";
import type { ParseOptions, ParseResult, StringifyOptions } from "../parser";
import { parse, stringify } from "../parser";
import type { GraphDoc, Shape } from "../model/types";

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
    return this.kinds[kind]?.shape ?? "rounded";
  },
};

export interface GameTreeOptions extends Omit<DiagramOptions, "preset"> {}

/**
 * The game preset: a Diagram with game-tree defaults and the `.gametree` parser.
 * Layering is the same core code; walk mode is enabled by the preset flag.
 */
export class GameTree extends Diagram {
  static readonly preset = gameTreePreset;

  constructor(element: HTMLElement, options: GameTreeOptions = {}) {
    super(element, { ...options, preset: gameTreePreset });
  }

  /** Parse text and make it the current document. Diagnostics are kept, not thrown. */
  load(text: string, options: ParseOptions = {}): ParseResult {
    const result = parse(text, options);
    this.setDoc(result.doc, result.diagnostics);
    return result;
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
