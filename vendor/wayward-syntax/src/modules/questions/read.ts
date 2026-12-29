import { inherit, walk } from "../../core/keys.ts";
import { split, unescape } from "../../core/text.ts";
import { items, read } from "../../core/values.ts";
import type { Node, Schema } from "../../core/types.ts";

export interface Question {
  id: string;
  line: number;
  type: string;
  text: string;
  answers: string[];
  groups: string[][];
  pairs: [string, string][];
  correct: string[];
  alsoAccept: string[];
  reject: string[];
  points: number;
  scoring: string;
  range: number | null;
  unit: string;
  slider: string;
  rows: string[];
  buckets: string[];
  targets: { label: string; x: number; y: number }[];
  parts: { kind: string; label: string; points: number | null }[];
  negate: boolean;
  hitRadius: number | null;
  media: string[];
}

const ALL = ["open", "list", "sort", "rank", "cloze", "parts", "hotspot", "match"];
const MAPPED = ["match", "classification", "diagram"];

const pair = (text: string): [string, string] => {
  const [left = "", right = ""] = split(text, "::");
  return [left, right];
};

function kindOf(declared: string, text: string, answers: string[], correct: string[], range: unknown): string {
  if (declared) return declared.toLowerCase();
  if (answers.some((a) => a.includes("::"))) return "match";
  if (text.includes("[blank]")) return "cloze";
  if (range !== null) return "range";
  if (correct.length > 1) return "multiple";
  return answers.length > 1 ? "choice" : "open";
}

export function readQuestion(node: Node, chain: Node[] = []): Question {
  const up = [node, ...[...chain].reverse()];
  const own = (key: string) => node.settings.filter((s) => s.key === key);
  const list = (key: string) => items(own(key)).map(unescape);
  const one = (key: string) => unescape(inherit(key, ...up) ?? "");
  const number = (key: string) => (one(key) === "" ? null : Number(one(key)));
  const answerRows = (own("answers").length ? read({ is: "rows", help: "" }, own("answers")) : []) as string[][];
  const answers = answerRows.flat();
  const correct = list("correct");
  const body = node.body.map((l) => l.text).join("\n");
  const type = kindOf(one("type"), `${node.name}\n${body}`, answers, correct, number("range"));
  const mapped = type === "match" ? answers : MAPPED.includes(type) ? correct : [];
  const fallback = ALL.includes(type) || answers.length === 1 ? answers : answers.slice(0, 1);
  return {
    id: one("id"),
    line: node.line,
    type,
    text: node.name,
    answers,
    groups: answerRows.length > 1 ? answerRows : answers.map((a) => [a]),
    pairs: mapped.map(pair),
    correct: correct.length || MAPPED.includes(type) ? correct : fallback,
    alsoAccept: list("also-accept"),
    reject: list("reject"),
    points: number("points") ?? 1,
    scoring: one("scoring"),
    range: number("range"),
    unit: one("unit"),
    slider: one("slider"),
    rows: list("rows"),
    buckets: list("buckets"),
    targets: list("targets").map((target) => {
      const [label = "", spot = ""] = split(target, "@");
      const [x = 0, y = 0] = spot.split(",").map(Number);
      return { label, x, y };
    }),
    parts: items([]).concat(own("parts").flatMap((s) => split(s.value, "|"))).map((part) => {
      const [kind = "", label = "", points] = split(part, "::");
      return { kind, label, points: points ? Number(points) : null };
    }),
    negate: /^(yes|true|on)$/i.test(one("negate")),
    hitRadius: number("hit-radius"),
    media: items(up.map((n) => n.settings.filter((s) => s.key === "media")).find((s) => s.length) ?? []),
  };
}

export function questions(tree: Node, schema: Schema): Question[] {
  const out: Question[] = [];
  walk(tree, schema, (node, part, chain) => {
    if (part.expand && node.level > 2 && chain.length) out.push(readQuestion(node, chain));
  });
  return out;
}
