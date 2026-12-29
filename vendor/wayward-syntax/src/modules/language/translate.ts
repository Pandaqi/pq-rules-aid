import { problem } from "../../core/text.ts";
import type { Node, Problem } from "../../core/types.ts";

const all = (node: Node): Node[] => [node, ...node.nodes.flatMap(all)];
const id = (node: Node) => node.settings.find((s) => s.key === "id")?.value;

function overlay(target: Node, words: Node) {
  const replaced = new Set(words.settings.map((s) => s.key));
  target.settings = [
    ...target.settings.filter((s) => !replaced.has(s.key) && s.key !== "translates"),
    ...words.settings.filter((s) => s.key !== "translates"),
  ];
  if (words.name) target.name = words.name;
  if (words.body.length) target.body = words.body;
}

export function translate(base: Node, words: Node): { tree: Node; problems: Problem[] } {
  const tree: Node = JSON.parse(JSON.stringify(base));
  const known = new Map(all(tree).slice(1).map((n) => [id(n), n]));
  const problems: Problem[] = [];
  overlay(tree, words);
  for (const node of all(words).slice(1)) {
    const own = id(node);
    const target = own ? known.get(own) : undefined;
    if (target) overlay(target, node);
    else
      problems.push(problem(node.line, own ? `Nothing in the original has the id "${own}"` : `"${node.name}" has no id, so it cannot be matched`, "Give it the same id as in the original file"));
  }
  return { tree, problems };
}
