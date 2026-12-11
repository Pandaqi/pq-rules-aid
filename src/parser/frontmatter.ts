import type { Diagnostic, Format, IndentStyle } from "../model/types";
import { isFormat, isIndentStyle } from "../model/types";
import type { SourceLine } from "./normalize";
import { isBlank } from "./normalize";
import { stripOuterQuotes } from "./attrs";
import { pushDiagnostic } from "./diagnostics";

export interface FrontMatter {
  meta: Record<string, string>;
  format?: Format;
  /** Set when `format:` named an unknown value. The parser then uses outline. */
  formatInvalid: boolean;
  indent?: IndentStyle;
  /** Index of the first content line. */
  startIndex: number;
  /** Source line per front matter key, for diagnostics. */
  keyLines: Record<string, number>;
  diagnostics: Diagnostic[];
}

/** Read an optional flat front matter block. Tabs are irrelevant here. */
export function readFrontMatter(lines: SourceLine[]): FrontMatter {
  const diagnostics: Diagnostic[] = [];
  const meta: Record<string, string> = {};
  let first = 0;
  while (first < lines.length && isBlank(lines[first])) first++;
  if (first >= lines.length || lines[first].raw.trim() !== "---") {
    return { meta, formatInvalid: false, startIndex: 0, keyLines: {}, diagnostics };
  }

  let end = -1;
  for (let index = first + 1; index < lines.length; index++) {
    if (lines[index].raw.trim() === "---") {
      end = index;
      break;
    }
  }
  if (end < 0) {
    pushDiagnostic(diagnostics, "E_ATTR", lines[first].number, 1);
    end = lines.length;
  }

  let format: Format | undefined;
  let formatInvalid = false;
  let indent: IndentStyle | undefined;
  const keyLines: Record<string, number> = {};

  for (let index = first + 1; index < end; index++) {
    const line = lines[index];
    const text = line.raw.trim();
    if (!text || text.startsWith("#")) continue;
    const colon = text.indexOf(":");
    if (colon < 1) {
      pushDiagnostic(diagnostics, "E_ATTR", line.number, 1);
      continue;
    }
    const key = text.slice(0, colon).trim();
    const rawValue = text.slice(colon + 1).trim();
    if (!key) {
      pushDiagnostic(diagnostics, "E_ATTR", line.number, 1);
      continue;
    }
    const value = stripOuterQuotes(rawValue).value;
    keyLines[key] = line.number;
    if (key === "format") {
      if (isFormat(value)) {
        format = value;
      } else {
        formatInvalid = true;
        pushDiagnostic(diagnostics, "E_FORMAT", line.number, 1, { format: value });
      }
    } else if (key === "indent") {
      if (isIndentStyle(value)) indent = value;
    } else {
      meta[key] = value;
    }
  }

  return { meta, format, formatInvalid, indent, startIndex: end + 1, keyLines, diagnostics };
}
