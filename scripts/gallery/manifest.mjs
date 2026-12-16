/**
 * Read, validate and describe every gallery template.
 *
 * This module is build-time only. It imports the TypeScript parser and model
 * helpers directly; nothing in `src/` imports it back.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "../../src/parser/index.ts";
import { getStart, maxDepth, outgoing, pathFromStart } from "../../src/model/doc.ts";

export const BASE_URL = "https://rulesaid.pandaqi.com";
export const GALLERY_DIR = "templates";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RANGE = /^\d+(?:-\d+)?$/;
const COMPLEXITIES = new Set(["light", "medium", "heavy"]);
const FORMATS = new Set(["outline", "headings"]);
const DIRECTIONS = new Set(["down", "right", "up", "left"]);
const GRAPH_WARNINGS = new Set(["W_UNREACHABLE", "W_NO_OUTCOMES", "W_DUP_EDGE", "W_FORMAT_FALLBACK"]);
const VARIANT = /^(.+)\.([a-z]{2})\.ruletree(\.md)?$/;

/** Lowercase, ASCII, hyphenated. The same rule as the parser's auto IDs. */
export function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** `.ruletree.md` implies headings; `.ruletree` implies outline. */
export function formatOfFile(file) {
  return file.endsWith(".ruletree.md") ? "headings" : "outline";
}

export function templateFiles(directory) {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".ruletree") || file.endsWith(".ruletree.md"))
    .sort((a, b) => a.localeCompare(b));
}

/** `wingspan-turn.nl.ruletree` -> base `wingspan-turn.ruletree`, locale `nl`. */
export function variantOfFile(file) {
  const match = VARIANT.exec(file);
  if (!match) return undefined;
  return { base: `${match[1]}.ruletree${match[3] ?? ""}`, locale: match[2] };
}

export function isLocaleVariant(file) {
  return variantOfFile(file) !== undefined;
}

function asRange(value) {
  const [low, high] = String(value).split("-").map(Number);
  return { min: low, max: Number.isFinite(high) ? high : low };
}

/**
 * One template in, one manifest record (or a list of problems) out.
 * The record is what the pages and the manifest.json use.
 */
export function readTemplate(directory, file) {
  const text = readFileSync(join(directory, file), "utf8");
  const variant = variantOfFile(file);
  const problems = [];
  let doc;
  let diagnostics = [];
  try {
    const result = parse(text, { filename: file });
    doc = result.doc;
    diagnostics = result.diagnostics;
  } catch (error) {
    return { file, text, problems: [`${file}: the parser threw: ${error?.message ?? error}`] };
  }

  for (const diagnostic of diagnostics) {
    const isGraph = GRAPH_WARNINGS.has(diagnostic.code);
    if (diagnostic.severity === "error" || isGraph) {
      problems.push(`${file}:${diagnostic.line}:${diagnostic.column} ${diagnostic.code} ${diagnostic.message}`);
    }
  }

  const meta = doc.meta ?? {};
  const extensionFormat = formatOfFile(file);
  const format = doc.format ?? extensionFormat;
  const title = (meta.title ?? "").trim();
  const slug = (meta.slug ?? "").trim() || slugify(title) || file.replace(/\.ruletree(\.md)?$/, "");
  const tags = String(meta.tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const cover = String(meta.cover ?? "").trim();

  const require = (key, value, test, expectation) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      problems.push(`${file}: missing required front matter "${key}"`);
      return;
    }
    if (test && !test(String(value))) problems.push(`${file}: "${key}" ${expectation}`);
  };

  require("title", title, (value) => value.length >= 3 && value.length <= 60, "must be 3-60 characters");
  require("players", meta.players, (value) => RANGE.test(value.trim()), "must be a number or number-number");
  require("time", meta.time, (value) => RANGE.test(value.trim()), "must be minutes as a number or number-number");
  require("complexity", meta.complexity, (value) => COMPLEXITIES.has(value.trim().toLowerCase()), "must be light, medium or heavy");
  require("source", meta.source, (value) => value.trim().startsWith("https://"), "must start with https://");
  require("start", meta.start, null, "");

  if (!SLUG.test(slug)) problems.push(`${file}: slug "${slug}" must be lowercase a-z0-9-`);
  if (cover && !/^https:\/\//.test(cover)) problems.push(`${file}: "cover" must start with https://`);
  if (!tags.length) problems.push(`${file}: tags must list at least one tag`);
  if (!FORMATS.has(format)) problems.push(`${file}: format "${format}" is not outline or headings`);
  if (format !== extensionFormat) {
    problems.push(`${file}: format "${format}" does not match the .${file.endsWith(".md") ? "md" : "ruletree"} extension (${extensionFormat})`);
  }

  const nodeCount = doc.nodes.length;
  if (nodeCount < 4) problems.push(`${file}: a tree needs at least 4 nodes, this one has ${nodeCount}`);
  if (nodeCount > 60) problems.push(`${file}: a tree may have at most 60 nodes, this one has ${nodeCount}`);

  const ids = new Set(doc.nodes.map((node) => node.id));
  if (ids.size !== nodeCount) problems.push(`${file}: two nodes share an id`);

  const start = (meta.start ?? "").trim() || getStart(doc)?.id || "";
  if (start && !ids.has(start)) problems.push(`${file}: start "${start}" names no node`);

  const reachable = new Set(pathFromStart(doc));
  const unreachable = doc.nodes.map((node) => node.id).filter((id) => !reachable.has(id));
  if (unreachable.length) problems.push(`${file}: unreachable node(s): ${unreachable.join(", ")}`);

  for (const node of doc.nodes) {
    if (node.kind === "decision" && outgoing(doc, node.id).length === 0) {
      problems.push(`${file}: decision "${node.id}" has no outgoing edge`);
    }
  }

  const seen = new Set();
  for (const edge of doc.edges) {
    const key = `${edge.from}\u0000${edge.to}\u0000${edge.role ?? "link"}`;
    if (seen.has(key)) problems.push(`${file}: duplicate edge ${edge.from} -> ${edge.to}`);
    seen.add(key);
  }

  const depth = maxDepth(doc);
  if (format === "headings" && depth > 6) {
    problems.push(`${file}: heading depth ${depth} is deeper than six`);
  }

  const direction = DIRECTIONS.has(meta.direction) ? meta.direction : "down";
  const entry = {
    slug,
    title,
    format,
    players: String(meta.players ?? "").trim(),
    time: String(meta.time ?? "").trim(),
    complexity: String(meta.complexity ?? "").trim().toLowerCase(),
    tags,
    nodeCount,
    source: String(meta.source ?? "").trim(),
    cover,
    file,
    direction,
    description: (meta.description ?? "").trim(),
  };

  return { file, text, doc, diagnostics, entry, problems, locale: variant?.locale, baseFile: variant?.base };
}

/** Every template plus every problem, unsorted. Build and tests share this. */
export function buildManifest(directory = GALLERY_DIR) {
  const records = templateFiles(directory).map((file) => readTemplate(directory, file));
  const problems = records.flatMap((record) => record.problems);
  const baseRecords = records.filter((record) => record.entry && !record.locale);
  const locales = new Map(baseRecords.map((record) => [record.file, []]));

  for (const record of records) {
    if (!record.locale || !record.entry) continue;
    const group = locales.get(record.baseFile);
    if (!group) {
      problems.push(`${record.file}: no base file ${record.baseFile} for this translation`);
      continue;
    }
    group.push(record);
  }

  const slugs = new Map();
  for (const record of baseRecords) {
    const existing = slugs.get(record.entry.slug);
    if (existing) {
      problems.push(`${record.file}: slug "${record.entry.slug}" is also used by ${existing}`);
    } else {
      slugs.set(record.entry.slug, record.file);
    }
  }

  const entries = baseRecords
    .map((record) => {
      const variants = {};
      for (const variant of locales.get(record.file) ?? []) {
        if (!variant.entry) continue;
        variants[variant.locale] = {
          file: variant.file,
          title: variant.entry.title,
          description: variant.entry.description,
          tags: variant.entry.tags,
        };
      }
      return { ...record.entry, variants };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
  return { records, entries, problems };
}

export function matchesPlayerRange(players, filter) {
  if (!filter || filter === "any") return true;
  const { min, max } = asRange(players);
  if (filter === "5+") return max >= 5;
  const wanted = Number(filter);
  return Number.isFinite(wanted) && min <= wanted && wanted <= max;
}

export function matchesTimeRange(time, filter) {
  if (!filter || filter === "any") return true;
  const { min, max } = asRange(time);
  if (filter === "under30") return max < 30;
  if (filter === "30-60") return min <= 60 && max >= 30;
  if (filter === "60plus") return max > 60;
  return true;
}

export function humanRange(value) {
  const { min, max } = asRange(value);
  return min === max ? String(min) : `${min}–${max}`;
}
