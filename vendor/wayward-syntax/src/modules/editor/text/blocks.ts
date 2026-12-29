import type { Node } from "../../../core/types.ts";

export interface Place {
  node: Node;
  path: string;
}

export function flatten(node: Node, path = ""): Place[] {
  const below = node.nodes.flatMap((next, i) => flatten(next, path ? `${path}.${i}` : `${i}`));
  return [{ node, path }, ...below];
}

export const find = (tree: Node, path: string): Node | undefined => flatten(tree).find((p) => p.path === path)?.node;

function after(lines: string[], tree: Node, node: Node, level: number): number {
  const order = flatten(tree).map((p) => p.node);
  const next = order.slice(order.indexOf(node) + 1).find((other) => other.level <= level);
  return next ? next.line - 1 : lines.length;
}

export const blockEnd = (lines: string[], tree: Node, node: Node) => after(lines, tree, node, node.level);
export const ownEnd = (lines: string[], tree: Node, node: Node) => after(lines, tree, node, 6);

export const titled = (node: Node, lines: string[]) => /^#[ \t]/.test(lines[node.line - 1] ?? "");

export function settingStart(lines: string[], tree: Node, node: Node): number {
  if (tree.front && node === tree) return lines.indexOf("---", 1);
  let at = node !== tree || titled(node, lines) ? node.line : 0;
  const end = ownEnd(lines, tree, node);
  for (let i = at; i < end; i++) {
    const line = lines[i]!;
    if (line.startsWith("//")) at = i + 1;
    else if (line.trim()) break;
  }
  return at;
}

export function trimmed(lines: string[], at: number): number {
  while (at > 0 && !lines[at - 1]!.trim()) at--;
  return at;
}

export function runs(node: Node): [number, number][] {
  const out: [number, number][] = [];
  for (const { line } of node.body) {
    const last = out.at(-1);
    if (last && last[1] === line - 1) last[1] = line;
    else out.push([line - 1, line]);
  }
  return out;
}
