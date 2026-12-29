import { inherit } from "../../core/keys.ts";
import { problem } from "../../core/text.ts";
import { items } from "../../core/values.ts";
import type { Node, Problem } from "../../core/types.ts";
import { readQuestion } from "./read.ts";

const NEEDS_CORRECT = ["multiple", "matrix", "classification", "diagram", "odd-one-out"];
const PICKS = ["choice", "multiple", "odd-one-out"];
const NO_WRONG = ["open", "list", "sort", "rank", "match", "cloze", "matrix", "classification", "parts"];

export function expandShort(node: Node): Problem[] {
  const short = node.settings.filter((s) => s.key === "answer" || s.key === "wrong");
  if (!short.length) return [];
  const take = (key: string) => items(short.filter((s) => s.key === key));
  const right = take("answer");
  const wrong = take("wrong");
  const line = short[0]!.line;
  const long = `answers => ${[...right, ...wrong].join(" | ")} and correct => ${right.join(" | ") || "..."}`;
  const clash = node.settings.some((s) => s.key === "answers" || s.key === "correct");
  const type = inherit("type", node)?.toLowerCase() ?? "";
  if (wrong.length && (clash || NO_WRONG.includes(type)))
    return [problem(line, clash ? '"wrong" cannot be used together with "answers"' : `A ${type} question has no wrong options`, `Write the long form: ${long}`)];
  if (clash)
    return [problem(line, '"answer" cannot be used together with "answers" or "correct"', `Write the long form: ${long}`)];
  node.settings = node.settings.filter((s) => !short.includes(s));
  node.settings.push({ key: "answers", value: [...right, ...wrong].join(" | "), line });
  node.settings.push({ key: "correct", value: right.join(" | "), line });
  return [];
}

export function checkQuestion(node: Node, chain: Node[]): Problem[] {
  if (!node.settings.some((s) => s.key === "answers" || s.key === "type")) return [];
  const q = readQuestion(node, chain);
  const own = (key: string) => node.settings.find((s) => s.key === key);
  const line = own("correct")?.line ?? own("type")?.line ?? node.line;
  if (NEEDS_CORRECT.includes(q.type) && !own("correct"))
    return [problem(line, `A ${q.type} question cannot guess which answers are right`, `Add "correct => ..." and say which of: ${q.answers.join(" | ")}`)];
  if (!PICKS.includes(q.type)) return [];
  return q.correct
    .filter((c) => !q.answers.includes(c))
    .map((c) => problem(line, `"${c}" is marked correct but is not one of the answers`, `Use one of: ${q.answers.join(" | ")}`));
}
