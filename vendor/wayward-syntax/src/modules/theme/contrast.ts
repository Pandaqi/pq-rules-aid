import { problem } from "../../core/text.ts";
import type { Node, Problem } from "../../core/types.ts";
import { contrast } from "./color.ts";

export { contrast };

export const MARKS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `mark-${n}`);

export const BEHIND: Record<string, string[]> = {
  ink: ["paper", "surface", "raised"],
  muted: ["paper", "surface"],
  "accent-ink": ["accent"],
  ...Object.fromEntries(["line", "accent", "second", "good", "warn", "bad", "focus", ...MARKS].map((name) => [name, ["paper"]])),
};

export const isText = (name: string) => name === "ink" || name === "muted" || name === "accent-ink";

export const faint = (line: number, front: string, back: string, ratio: number, least: number): Problem =>
  problem(line, `The contrast of ${front} on ${back} is ${ratio.toFixed(1)}, below ${least}`, `Make ${front} lighter or darker than ${back}`, "warning");

export function checkContrast(node: Node): Problem[] {
  const value = (key: string) => node.settings.find((s) => s.key === key);
  return Object.entries(BEHIND).flatMap(([front, backs]) =>
    backs.flatMap((back) => {
      const a = value(front);
      const b = value(back);
      const least = isText(front) ? 4.5 : 3;
      const ratio = a && b ? contrast(a.value, b.value) : undefined;
      return ratio === undefined || ratio >= least ? [] : [faint(a!.line, front, back, ratio, least)];
    }),
  );
}
