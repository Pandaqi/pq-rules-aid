export type Holds = "settings" | "items" | "lines" | "tree" | "prose";

export type Kind =
  | "text"
  | "auto"
  | "list"
  | "rows"
  | "pairs"
  | "number"
  | "yesno"
  | "duration"
  | "date"
  | "color"
  | "choice"
  | "ref";

export interface Key {
  is: Kind;
  help: string;
  also?: string[];
  words?: Record<string, string>;
  choices?: string[];
  needed?: boolean;
  forAll?: boolean;
}

export type Keys = Record<string, Key>;

export interface Part {
  holds: Holds;
  keys: Keys;
  words?: Record<string, string>;
  kinds?: Record<string, Part>;
  many?: boolean;
  inside?: Part;
  open?: (node: Node) => boolean;
  check?: (node: Node, chain: Node[]) => Problem[];
  expand?: (node: Node) => Problem[];
}

export interface Schema {
  tool: string;
  extensions: string[];
  head: Keys;
  body?: Holds;
  parts: Record<string, Part>;
}

export interface Setting {
  key: string;
  value: string;
  line: number;
}

export interface Line {
  text: string;
  line: number;
}

export interface Node {
  name: string;
  kind: string;
  level: number;
  line: number;
  front?: boolean;
  remarks: string[];
  settings: Setting[];
  body: Line[];
  nodes: Node[];
}

export interface Problem {
  line: number;
  level: "error" | "warning";
  why: string;
  fix: string;
}
