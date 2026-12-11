/**
 * Text runs, word wrap and node boxes. Pure functions: the only outside input
 * is the `measure` callback, so the layout runs in Node and in the browser.
 */
import type { GraphNode, Media, MediaPosition, Shape } from "../model/types";
import type { LayoutContext, Measure, NodeBox, TextRun, TextStyle } from "./contract";

export interface MediaReservation {
  position: MediaPosition;
  width: number;
  height: number;
}

/** The space a media box takes. Background images take none. */
export function mediaReservation(media: Media | undefined): MediaReservation | undefined {
  if (!media) return undefined;
  if (media.position === "background") return undefined;
  const iconOnly = !!media.icon && !media.image;
  const fallback =
    media.position === "top"
      ? { width: 96, height: 48 }
      : iconOnly
        ? { width: 24, height: 24 }
        : { width: 64, height: 64 };
  return {
    position: media.position,
    width: media.width ?? fallback.width,
    height: media.height ?? fallback.height,
  };
}

export function styleOf(options: LayoutContext["options"]): TextStyle {
  return {
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
    fontWeight: options.fontWeight,
    lineHeight: options.lineHeight,
    padX: options.padX,
    padY: options.padY,
  };
}

interface Cell {
  ch: string;
  bold: boolean;
  italic: boolean;
}

/** `**bold**`, `*italic*`, `***both***` and `\\*` escapes. Unmatched markers stay literal. */
export function splitRuns(text: string): TextRun[] {
  const runs: TextRun[] = [];
  let bold = false;
  let italic = false;
  let buffer = "";
  const flush = (): void => {
    if (!buffer) return;
    runs.push({ text: buffer, bold, italic });
    buffer = "";
  };

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "\\" && (text[index + 1] === "*" || text[index + 1] === "\\")) {
      buffer += text[index + 1];
      index++;
      continue;
    }
    if (char === "*" && text[index + 1] === "*") {
      const next = text[index + 2];
      if (bold || (next !== undefined && !/\s/.test(next))) {
        flush();
        bold = !bold;
        index++;
        continue;
      }
    }
    if (char === "*") {
      const next = text[index + 1];
      if (italic || (next !== undefined && !/\s/.test(next))) {
        flush();
        italic = !italic;
        continue;
      }
    }
    buffer += char;
  }
  flush();
  if (!runs.length) runs.push({ text: "", bold: false, italic: false });
  return runs;
}

function cellsOf(runs: TextRun[]): Cell[] {
  const cells: Cell[] = [];
  for (const run of runs) {
    for (const ch of run.text) cells.push({ ch, bold: run.bold, italic: run.italic });
  }
  return cells;
}

function runsOf(cells: Cell[]): TextRun[] {
  const runs: TextRun[] = [];
  let current: TextRun | undefined;
  for (const cell of cells) {
    if (current && current.bold === cell.bold && current.italic === cell.italic) {
      current.text += cell.ch;
      continue;
    }
    current = { text: cell.ch, bold: cell.bold, italic: cell.italic };
    runs.push(current);
  }
  return runs.length ? runs : [{ text: "", bold: false, italic: false }];
}

/** Width of one text run. Bold text is measured with a heavier weight. */
export function measureTextWidth(
  text: string,
  style: TextStyle,
  measure: Measure,
  bold = false,
): number {
  if (!text) return 0;
  const runStyle = bold ? { ...style, fontWeight: 700 } : style;
  return measure(text, runStyle);
}

export function runsWidth(runs: TextRun[], style: TextStyle, measure: Measure): number {
  let width = 0;
  for (const run of runs) width += measureTextWidth(run.text, style, measure, run.bold);
  return width;
}

function cellsWidth(cells: Cell[], style: TextStyle, measure: Measure): number {
  let width = 0;
  for (const run of runsOf(cells)) width += measureTextWidth(run.text, style, measure, run.bold);
  return width;
}

/**
 * Greedy word wrap. A word that is wider than the line breaks at character
 * boundaries, so text never overflows its box.
 */
export function wrapText(
  text: string,
  style: TextStyle,
  measure: Measure,
  maxWidth: number,
): TextRun[][] {
  const limit = Math.max(1, maxWidth);
  const cells = cellsOf(splitRuns(text));
  const words: Cell[][] = [];
  let word: Cell[] = [];
  for (const cell of cells) {
    if (cell.ch === " " || cell.ch === "\t" || cell.ch === "\n" || cell.ch === "\r") {
      if (word.length) {
        words.push(word);
        word = [];
      }
      continue;
    }
    word.push(cell);
  }
  if (word.length) words.push(word);
  if (!words.length) return [[{ text: "", bold: false, italic: false }]];

  const space: Cell = { ch: " ", bold: false, italic: false };
  const lines: Cell[][] = [];
  let line: Cell[] = [];

  for (const nextWord of words) {
    if (!line.length) {
      line = [...nextWord];
    } else {
      const candidate = [...line, space, ...nextWord];
      if (cellsWidth(candidate, style, measure) <= limit) {
        line = candidate;
      } else {
        lines.push(line);
        line = [...nextWord];
      }
    }

    while (line.length && cellsWidth(line, style, measure) > limit) {
      let fit = 1;
      while (
        fit < line.length &&
        cellsWidth(line.slice(0, fit + 1), style, measure) <= limit
      ) {
        fit++;
      }
      lines.push(line.slice(0, fit));
      line = line.slice(fit);
    }
  }
  if (line.length) lines.push(line);
  return lines.map(runsOf);
}

export interface MeasuredNode {
  box: NodeBox;
  media?: MediaReservation;
}

/**
 * Measure one node at the current metrics. `node.size` wins, because an
 * editor pin keeps its size. The shape reserves room for a diamond or ellipse.
 */
export function measureNode(
  node: GraphNode,
  context: LayoutContext,
  shape: Shape,
): MeasuredNode {
  const options = context.options;
  const style = styleOf(options);
  const media = mediaReservation(node.media);
  const room = shape === "ellipse" ? 0.78 : shape === "diamond" ? 0.64 : 1;
  const leftReserve =
    media?.position === "left" ? media.width + options.mediaGap : 0;
  const topReserve =
    media?.position === "top" ? media.height + options.mediaGap : 0;
  const leftHeight = media?.position === "left" ? media.height : 0;

  const innerMax = Math.max(20, options.maxNodeWidth - options.padX * 2 - leftReserve);
  const wrapWidth = Math.max(12, innerMax * room);
  const lines = wrapText(node.text, style, context.measure, wrapWidth);
  let textWidth = 0;
  for (const line of lines) {
    textWidth = Math.max(textWidth, runsWidth(line, style, context.measure));
  }

  const topWidth = media?.position === "top" ? media.width + options.padX * 2 : 0;
  let width = Math.max(
    options.minNodeWidth + leftReserve,
    textWidth / room + leftReserve + options.padX * 2,
    topWidth,
  );
  width = Math.min(options.maxNodeWidth, Math.max(1, width));
  width = Math.max(width, Math.min(options.minNodeWidth, options.maxNodeWidth));

  let height =
    Math.max(
      options.padY * 2 + lines.length * options.fontSize * options.lineHeight,
      leftHeight + options.padY * 2,
    ) + topReserve;

  if (node.size) {
    width = Math.max(40, node.size.w);
    height = Math.max(40, node.size.h);
  }

  const box: NodeBox = {
    id: node.id,
    x: 0,
    y: 0,
    w: Math.round(width * 100) / 100,
    h: Math.round(height * 100) / 100,
    lines,
    kind: node.kind,
    shape,
    pinned: !!node.pos,
  };
  if (node.media) box.media = node.media;
  return { box, media };
}
