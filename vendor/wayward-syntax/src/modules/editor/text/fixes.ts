import { closest } from "../../../core/keys.ts";
import type { Problem } from "../../../core/types.ts";

export function fixLine(problem: Problem, line: string): { line: string; word: string } | undefined {
  const wrong = /"([^"]*)"/.exec(problem.why)?.[1];
  if (!wrong) return undefined;
  const known = /one of: (.*)$/.exec(problem.fix)?.[1]?.split(", ");
  const word = /Did you mean "([^"]*)"/.exec(problem.fix)?.[1] ?? (known && closest(wrong, known));
  const from = problem.why.includes("choices") ? line.indexOf("=>") + 2 : 0;
  const at = line.indexOf(wrong, from);
  if (!word || word === wrong || at < 0) return undefined;
  return { line: line.slice(0, at) + word + line.slice(at + wrong.length), word };
}
