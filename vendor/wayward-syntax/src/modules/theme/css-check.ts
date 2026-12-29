import { problem } from "../../core/text.ts";
import type { Problem } from "../../core/types.ts";
import { leavesFolder, OWN_FOLDER, safeFile } from "./safe.ts";
import { THINGS } from "./words.ts";

const VALUE = `(?:"[^"]*"|'[^']*'|[\\w-]+)`;
const STATE = `(?:::?[a-z-]+(?:\\((?:odd|even|[\\dn+ -]+)\\))?|\\[(?:aria-[a-z-]+|data-(?!thing)[a-z-]+|disabled|open)(?:[~|^$*]?=${VALUE})?\\])*`;
const PART = `\\[data-thing=["']?(?:${THINGS.join("|")})["']?\\]${STATE}`;
const SELECTOR = new RegExp(`^${PART}(?:(?:\\s*[>+~]\\s*|\\s+)${PART})*$`);
const TOKENS = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|[{};]|[^"'{};/]+|[\s\S]/g;
const GROUP = /^@(media|supports|container|layer)\b/;
const WHOLE = /^@(keyframes|font-face)\b/;

type Inside = "rules" | "styles" | "steps";

const FIX = `Select only [data-thing="..."] with ${THINGS.join(", ")}, plus states such as :hover`;

export function checkCss(text: string): Problem[] {
  const out: Problem[] = [];
  const open: Inside[] = [];
  let prelude = "";
  let start = 1;
  let line = 1;
  const bad = (why: string, fix = FIX) => out.push(problem(start, why, fix));

  const links = () => {
    for (const [, , target = ""] of prelude.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi))
      if (leavesFolder(target)) bad(`"${target}" is outside the theme's folder`, OWN_FOLDER);
      else if (!safeFile(target)) bad(`"${target}" is not a file next to the theme`, "Use a relative path, nothing from the network");
  };

  const enter = (rule: string): Inside => {
    const inside = open.at(-1);
    if (inside === "steps") return "steps";
    if (rule.startsWith("@")) {
      if (WHOLE.test(rule)) return "steps";
      if (!GROUP.test(rule)) bad(`"${rule}" is not allowed`, "Use @media, @supports, @container, @keyframes or @font-face");
      return inside ?? "rules";
    }
    const nested = inside === "styles" ? rule.replace(/&/g, "[data-thing=bar]") : rule;
    if (!nested.split(",").every((one) => SELECTOR.test(one.trim()))) bad(`"${rule}" reaches outside the ten things`);
    return "styles";
  };

  const end = () => {
    const rule = prelude.trim();
    if (rule.startsWith("@") && !open.includes("steps")) bad(`"${rule}" is not allowed`, "Put the rules in the file itself");
    links();
    prelude = "";
  };

  for (const [token] of text.matchAll(TOKENS)) {
    if (token === "{") {
      open.push(enter(prelude.trim()));
      links();
      prelude = "";
    } else if (token === "}") {
      links();
      open.pop();
      prelude = "";
    } else if (token === ";") end();
    else if (!token.startsWith("/*")) {
      if (!prelude.trim()) start = line + (/^\s*/.exec(token)![0].match(/\n/g)?.length ?? 0);
      prelude += token;
    }
    line += token.match(/\n/g)?.length ?? 0;
  }
  if (prelude.trim().startsWith("@")) end();
  return out;
}
