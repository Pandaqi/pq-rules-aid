/** Text normalization: BOM, line endings, indentation columns and comments. */

export interface SourceLine {
  /** 1-based line number in the source file. */
  number: number;
  /** The whole line, without the line ending. */
  raw: string;
  /** The line without leading whitespace. */
  content: string;
  /** Leading whitespace measured in columns, with tabs expanded. */
  indent: number;
}

export const TAB_WIDTH = 4;

function indentOf(raw: string, tabWidth: number): { columns: number; length: number } {
  let columns = 0;
  let index = 0;
  while (index < raw.length) {
    const char = raw[index];
    if (char === "\t") {
      columns += tabWidth - (columns % tabWidth);
      index++;
    } else if (char === " ") {
      columns++;
      index++;
    } else {
      break;
    }
  }
  return { columns, length: index };
}

export function normalizeText(text: string, tabWidth: number = TAB_WIDTH): SourceLine[] {
  const withoutBom = text.replace(/^\uFEFF/, "");
  const rawLines = withoutBom.split(/\r\n|\r|\n/);
  return rawLines.map((raw, index) => {
    const { columns, length } = indentOf(raw, tabWidth);
    return {
      number: index + 1,
      raw,
      content: raw.slice(length),
      indent: columns,
    };
  });
}

/** Tabs if the first indented content line starts with a tab, else spaces. */
export function detectIndentStyle(lines: SourceLine[]): "spaces" | "tabs" {
  for (const line of lines) {
    if (line.indent > 0 && line.content.trim() !== "") {
      return line.raw.startsWith("\t") ? "tabs" : "spaces";
    }
  }
  return "spaces";
}

export function isBlank(line: SourceLine): boolean {
  return line.content.trim() === "";
}

/**
 * HTML comments can span lines. One scanner per parse; ask it about each line
 * in order and skip the line when it answers true.
 */
export class CommentScanner {
  private inComment = false;

  skip(content: string): boolean {
    const trimmed = content.trim();
    if (this.inComment) {
      if (trimmed.includes("-->")) this.inComment = false;
      return true;
    }
    if (trimmed.startsWith("<!--")) {
      if (!trimmed.includes("-->")) this.inComment = true;
      return true;
    }
    return false;
  }
}

/** Smallest indent of the content lines, comment lines excluded. */
export function commonIndent(lines: SourceLine[], from: number): number {
  const comments = new CommentScanner();
  let minimum = Number.POSITIVE_INFINITY;
  for (let index = from; index < lines.length; index++) {
    const line = lines[index];
    if (comments.skip(line.content)) continue;
    if (isBlank(line)) continue;
    minimum = Math.min(minimum, line.indent);
  }
  return Number.isFinite(minimum) ? minimum : 0;
}
