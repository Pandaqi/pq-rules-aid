#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { check, newWork, slug, type Problem } from "../core/describe";

const HELP = `pq-rules-aid <command>

  new <id>        write an example tree as <id>.ruletree
  check <file>    find mistakes
  preview <file>  write a page to try it, and say where it is
  export <file>   write <file>.html: the tree with everything, offline

  --json          answer as one object
`;

interface Answer { ok: boolean; problems: Problem[]; data: unknown; say?: string }

const WRONG_USE = 2;
const DIST = join(dirname(fileURLToPath(import.meta.url)), "..");

const examine = (path: string): Answer => check(readFileSync(path, "utf8"), basename(path));

const inline = (name: string) => readFileSync(join(DIST, name), "utf8").replace(/<\/(script|style)/gi, "<\\/$1");

function pageOf(text: string, title: string, lang: string): string {
  const table = join(DIST, `pq-rules-aid.${lang}.global.js`);
  const scripts = ["pq-rules-aid.global.js", `pq-rules-aid.${existsSync(table) ? lang : "en"}.global.js`];
  const escaped = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<!doctype html>
<html lang="${lang}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaped}</title>
<style>${inline("style.css")}</style>
<pq-rules-aid lang="${lang}"><script type="text/plain">${text.replace(/<\/script/gi, "<\\/script")}</script></pq-rules-aid>
${scripts.map((name) => `<script>${inline(name)}</script>`).join("\n")}
</html>
`;
}

function write(path: string, into: string): Answer {
  const answer = examine(path);
  if (!answer.ok) return answer;
  const text = readFileSync(path, "utf8");
  const facts = answer.data as { title: string; languages: string[] };
  mkdirSync(dirname(into), { recursive: true });
  writeFileSync(into, pageOf(text, facts.title || basename(path), facts.languages[0]!), "utf8");
  return { ...answer, data: { page: into }, say: into };
}

function create(id: string): Answer {
  const file = resolve(`${slug(id)}.ruletree`);
  if (existsSync(file)) {
    const problem = { file, line: 1, what: "That file exists", why: "It would be overwritten.", fix: "Choose another id" };
    return { ok: false, problems: [problem], data: null };
  }
  writeFileSync(file, newWork(id), "utf8");
  return { ok: true, problems: [], data: { file }, say: file };
}

const name = (path: string) => basename(path).replace(/\.[^.]+$/, "");

const COMMANDS: Record<string, (target: string) => Answer> = {
  new: create,
  check: (target) => examine(resolve(target)),
  preview: (target) => write(resolve(target), join(tmpdir(), "pq-rules-aid", `${name(target)}.html`)),
  export: (target) => write(resolve(target), resolve(`${name(target)}.html`)),
};

function main(args: string[]): number {
  const asJson = args.includes("--json");
  const [command, target] = args.filter((arg) => arg !== "--json");
  if (command === "--help") {
    console.log(HELP);
    return 0;
  }
  const run = COMMANDS[command ?? ""];
  const missing = command !== "new" && target && !existsSync(target);
  if (!run || !target || missing) {
    console.error(missing ? `There is no file ${target}.` : HELP);
    return WRONG_USE;
  }
  const { say, ...answer } = run(target);
  if (asJson) console.log(JSON.stringify(answer));
  else {
    for (const problem of answer.problems) console.log(`${problem.file}:${problem.line} ${problem.what} ${problem.fix}`);
    if (answer.ok) console.log(say ?? "All good.");
  }
  return answer.ok ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
