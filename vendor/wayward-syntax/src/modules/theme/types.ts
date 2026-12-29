import type { Problem } from "../../core/types.ts";

export type Display = "light" | "dark" | "high-contrast" | "print";

export type ThingName = "title" | "panel" | "button" | "choice" | "field" | "picture" | "tip" | "label" | "bar" | "line";

export interface Cast {
  x: number;
  y: number;
  blur: number;
  color: string;
}

export interface Box {
  look: string;
  fill: string;
  ink: string;
  line: string;
  width: number;
  style: "solid" | "dashed" | "dotted" | "double" | "hand";
  corner: number;
  edge: string;
  stripe: number;
  under: number;
  inset: number;
  shadow: Cast;
  glow: Cast;
  size: number;
  icon: string;
}

export interface ThingLook {
  look?: string[];
  icon?: boolean;
  color?: boolean;
  size?: [number, number];
}

export interface Look {
  tool: string;
  wears?: Partial<Record<ThingName, string>>;
  settings?: Record<string, string[]>;
  things?: Record<string, ThingLook>;
  icons?: string[];
  sounds?: string[];
}

export interface Font {
  family: string;
  files: { file: string; style: string }[];
}

export interface Thing {
  look?: string;
  icon?: string;
  color?: string;
  size?: number;
  corner?: string;
}

export type Found = Problem & { source: number };

export interface Theme {
  name: string;
  display: Display;
  colors: Record<string, string>;
  fonts: Record<string, Font>;
  shape: Record<string, string>;
  art: Record<string, string[]>;
  icons: Record<string, string>;
  sound: Record<string, string>;
  feel: Record<string, string>;
  settings: Record<string, string>;
  things: Record<string, Thing>;
  look: Record<ThingName, Box>;
  headingStyle: "regular" | "bold" | "capitals";
  css?: string;
  code?: string;
  own: { css?: string; code?: string };
  written: string[];
  problems: Found[];
}
