import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Diagnostic, GraphDoc } from "../../src/model/types";

const FIXTURES = join(import.meta.dir, "../fixtures");
const TEMPLATES = join(import.meta.dir, "../../templates");

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), "utf8");
}

export function template(name: string): string {
  return readFileSync(join(TEMPLATES, name), "utf8");
}

export function codes(diagnostics: Diagnostic[]): string[] {
  return diagnostics.map((entry) => entry.code);
}

export function errors(diagnostics: Diagnostic[]): Diagnostic[] {
  return diagnostics.filter((entry) => entry.severity === "error");
}

export function warnings(diagnostics: Diagnostic[]): Diagnostic[] {
  return diagnostics.filter((entry) => entry.severity === "warning");
}

/** Everything that must survive a write/read cycle. Line numbers and bookkeeping are not data. */
export function graphOf(doc: GraphDoc) {
  return {
    meta: doc.meta,
    nodes: doc.nodes.map((node) => ({
      id: node.id,
      text: node.text,
      kind: node.kind,
      shape: node.shape,
      note: node.note,
      rule: node.rule,
      group: node.group,
      classes: node.classes,
      media: node.media,
      pos: node.pos,
      size: node.size,
      attrs: node.attrs,
    })),
    edges: doc.edges.map((edge) => ({
      from: edge.from,
      to: edge.to,
      role: edge.role,
      label: edge.label,
      icon: edge.icon,
      style: edge.style,
      dash: edge.dash,
      arrow: edge.arrow,
      width: edge.width,
      ports: edge.ports,
      labelPos: edge.labelPos,
      attrs: edge.attrs,
    })),
  };
}

export const VALID_FIXTURES = [
  "simple-turn.gametree",
  "branch-loop.gametree",
  "headings-turn.gametree.md",
  "headings-merge.gametree.md",
  "second-root.gametree",
  "tabs-mixed.gametree",
  "attrs.gametree",
  "media.gametree",
  "edge-styles.gametree",
  "deep-headings.gametree.md",
  "wide.gametree",
] as const;

export const VALID_TEMPLATES = [
  "catan-turn.gametree",
  "catan-turn.gametree.md",
  "wingspan-turn.gametree",
  "wingspan-turn.gametree.md",
] as const;
