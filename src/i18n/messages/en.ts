import type { Messages } from "../types";

export const en: Messages = {
  locale: "en",
  dir: "ltr",
  codes: {
    E_INDENT: "This indent does not match an earlier level. The line is attached to the nearest parent above it.",
    E_DUP_ID: "The ID “{id}” is already used. This line gets an automatic ID instead.",
    E_UNKNOWN_REF: "No node has the ID “{target}”.{suggestions}",
    E_EMPTY_TEXT: "This line has no text.",
    E_ATTR: "This attribute block cannot be read.",
    E_START: "The start node “{id}” does not exist.",
    E_FORMAT: "Unknown format “{format}”. The file is read as an outline.",
    E_JUMP_NO_PARENT: "A jump line needs a node above it.",
    E_HEADING_DEPTH: "A heading can have at most six levels.",
    E_INTERNAL: "The parser hit an unexpected error. The part before it is kept.",
    W_HEADING_SKIP: "This heading skips {count} level(s). It becomes a child of the heading above it.",
    W_BAD_TAG: "“{tag}” is not a valid ID, so the heading text keeps it.",
    W_DUP_LABEL: "This line has both a [label] and a label attribute. The bracket label wins.",
    W_UNREACHABLE: "This node cannot be reached from the start.",
    W_NO_OUTCOMES: "This decision has no outgoing edge.",
    W_DUP_EDGE: "The edge {from} → {to} appears more than once. Only the first is kept.",
    W_UNKNOWN_ATTR: "Unknown attribute “{key}”. It is kept.",
    W_UNKNOWN_SHAPE: "Unknown shape “{value}”. The default for the kind is used.",
    W_UNKNOWN_EDGE: "Unknown edge value “{value}”. The default is used.",
    W_BAD_URL: "The URL “{value}” is not allowed and is dropped.",
    W_FORMAT_FALLBACK: "The tree is deeper than six levels, so it is written as an outline.",
    W_BAD_KIND: "“{value}” is not a valid kind. “action” is used.",
  },
  ui: {
    treeLabel: "Decision tree",
    empty: "No tree yet.",
    errorCount: "This tree has {count} error(s).",
    warningCount: "This tree has {count} warning(s).",
  },
};

export const messages: Record<string, Messages> = { en };

/** Locale fallback: an unknown or regional locale uses English. */
export function getMessages(locale?: string): Messages {
  if (!locale) return en;
  return messages[locale] ?? messages[locale.split("-")[0]] ?? en;
}
