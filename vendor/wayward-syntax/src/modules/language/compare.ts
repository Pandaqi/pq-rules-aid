import { problem } from "../../core/text.ts";
import type { Node, Problem } from "../../core/types.ts";
import { readQuestion } from "../questions/read.ts";

export function compare(a: Node, b: Node): Problem[] {
  const out: Problem[] = [];
  const warn = (x: Node, y: Node, what: string, left: string, right: string) =>
    out.push(problem(y.line, `${what} differs: ${left} at line ${x.line}, ${right} at line ${y.line}`, "Make both files say the same, or check that this is meant", "warning"));
  const count = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
  const go = (x: Node, y: Node, chainX: Node[], chainY: Node[]) => {
    if (x.nodes.length !== y.nodes.length) warn(x, y, "The number of items", count(x.nodes.length), count(y.nodes.length));
    if (x.settings.some((s) => s.key === "answers")) {
      const one = readQuestion(x, chainX);
      const two = readQuestion(y, chainY);
      if (one.type !== two.type) warn(x, y, "The type", one.type, two.type);
      else if (one.correct.length !== two.correct.length)
        warn(x, y, "The number of right answers", String(one.correct.length), String(two.correct.length));
    }
    x.nodes.slice(0, y.nodes.length).forEach((next, i) => go(next, y.nodes[i]!, [...chainX, x], [...chainY, y]));
  };
  go(a, b, [], []);
  return out;
}
