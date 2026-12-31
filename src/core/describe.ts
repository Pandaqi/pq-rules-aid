/** A tree as a work: its facts and its mistakes. Pure: no browser, no disk. */
import { formatMessage } from "../i18n/format";
import { en } from "../i18n/messages/en";
import { parse } from "../parser/parse";
import type { Diagnostic, GraphDoc } from "../model/types";

/** The facts every framework gives about a work. */
export interface WorkInfo {
  id: string;
  title: string;
  summary: string;
  kind: string;
  languages: string[];
  maker: string;
  version: string;
  seed: string;
  theme: string;
  topics: string[];
  ai: string[] | null;
  media: string[];
  count: Record<string, number>;
}

export interface Problem {
  file: string;
  line: number;
  what: string;
  why: string;
  fix: string;
}

const WHY = {
  error: "That part of the tree would be missing or wrong.",
  warning: "The tree shows, but probably not the way you meant.",
};

const FIXES: Record<string, string> = {
  E_INDENT: "Indent with the same steps as the lines around it.",
  E_DUP_ID: "Give one of the two steps another @name.",
  E_UNKNOWN_REF: "Point the arrow at an @name that exists, or add it.",
  E_EMPTY_TEXT: "Write what happens in this step.",
  E_ATTR: "Check the braces, quotes and @name on this line.",
  E_START: "Set start: to an @name that exists, or remove it.",
  E_FORMAT: "Use format: outline or format: headings.",
  E_JUMP_NO_PARENT: "Put the arrow below the step it starts from.",
  E_HEADING_DEPTH: "Use at most six # marks.",
};

export const slug = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "rules";

const list = (value: string | undefined): string[] =>
  (value ?? "").split(",").map((one) => one.trim()).filter(Boolean);

function factsOf(doc: GraphDoc): WorkInfo {
  const meta = doc.meta;
  const media = doc.nodes.flatMap((node) => (node.media?.image ? [node.media.image] : []));
  return {
    id: meta.id || slug(meta.title ?? ""),
    title: meta.title ?? "",
    summary: meta.summary ?? "",
    kind: "rules",
    languages: [meta.locale || meta.lang || "en"],
    maker: meta.maker || meta.author || "",
    version: meta.version ?? "",
    seed: meta.seed ?? "",
    theme: meta.theme ?? "",
    topics: list(meta.topics),
    ai: meta.ai === undefined ? null : list(meta.ai),
    media: [...new Set(media)].filter((path) => !/^(https?:|data:)/.test(path)).sort(),
    count: { steps: doc.nodes.length, links: doc.edges.length },
  };
}

export const describe = (text: string): WorkInfo => factsOf(parse(text).doc);

function problemOf(diagnostic: Diagnostic, file: string): Problem {
  const table = en.codes as Record<string, string>;
  return {
    file,
    line: Math.max(1, diagnostic.line),
    what: formatMessage(table[diagnostic.code] ?? diagnostic.code, { suggestions: "", ...diagnostic.params }),
    why: WHY[diagnostic.severity],
    fix: FIXES[diagnostic.code] ?? "Compare this line with the syntax guide.",
  };
}

export function check(text: string, file = "tree.ruletree"): { ok: boolean; problems: Problem[]; data: WorkInfo } {
  const { doc, diagnostics } = parse(text, { filename: file });
  const ok = doc.nodes.length > 0 && diagnostics.every((one) => one.severity !== "error");
  return { ok, problems: diagnostics.map((one) => problemOf(one, file)), data: factsOf(doc) };
}

/** A small tree to start from. */
export const newWork = (id: string): string => `---
id: ${slug(id)}
title: ${id.replace(/[-_]+/g, " ")}
start: draw
---

Draw one card @draw
  Can you play it? @can {kind: decision}
    [yes] Play it and end your turn @play {kind: end}
    [no] Keep it and end your turn @keep {kind: end}
`;
