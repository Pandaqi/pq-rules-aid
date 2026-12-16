/**
 * Check that a pq-game-buddy build made with `--without-rules-aid` really
 * leaves out the library. Scan a build folder for tree chunks and library
 * strings.
 *
 * Usage:
 *   bun run scripts/check-without-rules-aid.mjs <build-dir>
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const PATH_RULES = [
  ["rules-aid package", /pq-rules-aid|rules-?aid/i],
  ["tree source", /ruletree/i],
  ["tree chunk", /pq-(?:tree|node|walk|canvas|toolbar|editor)|turn-?guide/i],
];

const CONTENT_RULES = [
  ["package name", /pq-rules-aid/i],
  ["global name", /PQ_RULES_AID/],
  ["tree host", /data-rules-aid/i],
  ["tree text front matter", /---(?:\n|\\n)title:/],
  ["tree class", /\bpq-(?:tree|node|edge|canvas|walk|toolbar|detail|chrome|minimap|zoom|search|editor|source|status|print)\b/],
  ["library API", /\b(?:RulesAid|rulesAidPreset|mountRulebookTrees|DiagramOptions|VoiceSpeaker)\b/],
  ["diagnostic code", /\b(?:E_(?:INDENT|DUP_ID|UNKNOWN_REF|EMPTY_TEXT|ATTR|START|FORMAT|JUMP_NO_PARENT|HEADING_DEPTH|INTERNAL)|W_(?:HEADING_SKIP|BAD_TAG|DUP_LABEL|UNREACHABLE|NO_OUTCOMES|DUP_EDGE|UNKNOWN_ATTR|UNKNOWN_SHAPE|UNKNOWN_EDGE|BAD_URL|FORMAT_FALLBACK|BAD_KIND))\b/],
  ["library message key", /["'](?:toolbar\.(?:label|tree|list|fit|zoomIn|zoomOut|rotate|fullscreen|play|stop|print|display|search|help|voice|exportSvg|exportPng)|walk\.(?:label|continue|end|back|restart|exit|current|announce|finished)|diagnostics\.(?:title|more)|brief\.(?:showFull|showBrief|hint)|loopback\.(?:backTo|short)|share\.(?:loaded|download)|editor\.(?:srcNote|sharedNote|restoreButton))["']/],
  ["library message text", /(?:Tree controls|Rotate the tree|Exit walk mode|End of this path|Show the short tree|This tree came from a share link\.|Problems in this tree|Loaded from a file\. Download to keep changes\.)/],
  ["guide component", /\bTurnGuide\b|turn-guide/i],
];

const SKIP_DIRS = new Set([".git", "node_modules"]);

function allFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...allFiles(join(directory, entry.name)));
    } else if (entry.isFile()) {
      files.push(join(directory, entry.name));
    }
  }
  return files;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function excerpt(text, index, length) {
  const start = Math.max(0, text.lastIndexOf("\n", index - 1) + 1);
  const end = text.indexOf("\n", index);
  const line = text.slice(start, end === -1 ? undefined : end).trim();
  return line.length > length ? `${line.slice(0, length)}...` : line;
}

function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const target = args[0] ?? process.env.WITHOUT_RULES_AID_DIR;
  if (!target) {
    console.error("Usage: bun run scripts/check-without-rules-aid.mjs <build-dir>");
    process.exit(2);
  }
  const root = resolve(process.cwd(), target);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    console.error(`Build folder not found: ${root}`);
    process.exit(2);
  }

  const files = allFiles(root);
  if (!files.length) {
    console.error(`FAIL: no files found in ${root}. Point the check at a real build folder.`);
    process.exit(1);
  }
  const findings = [];
  for (const file of files) {
    const rel = relative(root, file).replaceAll("\\", "/");
    for (const [name, pattern] of PATH_RULES) {
      if (pattern.test(rel)) findings.push(`${rel}: path matches ${name} (${pattern})`);
    }
    let content;
    try {
      content = readFileSync(file, "utf8");
    } catch (error) {
      findings.push(`${rel}: could not read file (${error?.message ?? error})`);
      continue;
    }
    for (const [name, pattern] of CONTENT_RULES) {
      const match = pattern.exec(content);
      if (!match) continue;
      const line = lineOf(content, match.index);
      findings.push(
        `${rel}:${line}: content matches ${name} (${pattern}) -> ${excerpt(content, match.index, 140)}`,
      );
    }
  }

  if (findings.length) {
    console.error(`FAIL: the without-rules-aid build still contains ${findings.length} marker(s):`);
    for (const finding of findings) console.error(`  ${finding}`);
    process.exit(1);
  }
  console.log(`OK: scanned ${files.length} file(s) in ${root}. No rules-aid chunks or strings found.`);
}

main();
