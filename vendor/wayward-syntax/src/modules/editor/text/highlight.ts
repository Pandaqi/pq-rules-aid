import { SETTING } from "../../../core/text.ts";

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const span = (kind: string, text: string) => (text ? `<span class="ws-${kind}">${escapeHtml(text)}</span>` : "");

const value = (text: string) =>
  text
    .split(/(\\.| \| |::|->| @ )/)
    .map((piece, i) => (i % 2 && piece[0] !== "\\" ? span("sign", piece) : escapeHtml(piece)))
    .join("");

function plain(line: string): string {
  if (/^#{1,6}([ \t]|$)/.test(line)) return span("head", line);
  if (line.startsWith("//")) return span("remark", line);
  if (!SETTING.test(line)) return value(line);
  const at = line.indexOf("=>");
  const key = line.slice(0, at).trimEnd();
  return span("key", key) + escapeHtml(line.slice(key.length, at)) + span("sign", "=>") + value(line.slice(at + 2));
}

export function highlight(lines: string[]): string[] {
  let fenced = false;
  return lines.map((line) => {
    const fence = line.startsWith("```");
    const html = fence || fenced ? span("fence", line) : plain(line);
    if (fence) fenced = !fenced;
    return html;
  });
}
