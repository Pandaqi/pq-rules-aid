import { split } from "../../core/text.ts";
import type { Line, Node } from "../../core/types.ts";

const all = (node: Node): Node[] => [node, ...node.nodes.flatMap(all)];

export function refs(tree: Node): { file: string; part: string }[] {
  return all(tree)
    .flatMap((n) => n.settings.filter((s) => s.key === "include"))
    .flatMap((s) => split(s.value, "|"))
    .filter(Boolean)
    .map((ref) => {
      const [file = "", part = ""] = ref.split("#");
      return { file, part };
    });
}

export function fences(tree: Node): { tool: string; text: string; line: number }[] {
  const found = (body: Line[]) => {
    const out: { tool: string; text: string; line: number }[] = [];
    let open: { tool: string; lines: string[]; line: number } | undefined;
    for (const { text, line } of body) {
      if (!open && text.startsWith("```")) open = { tool: text.slice(3).trim(), lines: [], line };
      else if (open && text.startsWith("```")) {
        out.push({ tool: open.tool, text: open.lines.join("\n"), line: open.line });
        open = undefined;
      } else open?.lines.push(text);
    }
    return out;
  };
  return all(tree).flatMap((n) => found(n.body));
}
