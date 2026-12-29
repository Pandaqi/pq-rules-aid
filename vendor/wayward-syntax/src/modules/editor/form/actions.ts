import { findKey } from "../../../core/keys.ts";
import { addBlock, removeBlock, setBody, setName, setValue } from "../text/edits.ts";
import { find } from "../text/blocks.ts";
import { MANY } from "./fields.ts";
import { blocks, spokenName, type FormState } from "./form.ts";

export function change(state: FormState, target: HTMLInputElement): string[] | undefined {
  const { words, language, schema, added } = state;
  const { field, color, add, addname, sub, part } = target.dataset;
  const value = target.value.replace(/\r\n/g, "\n");
  if (add !== undefined || addname !== undefined) {
    if (value.trim()) added.add(`${add ?? addname}:${value.trim()}`);
    return state.lines;
  }
  if (part !== undefined) {
    if (!value) return undefined;
    const own = schema.parts[value];
    const name = value === "*" ? words.newPart : spokenName(value, own, language);
    return addBlock(state, "", `## ${name}${value !== "*" && own?.many ? `: ${words.newItem}` : ""}`);
  }
  if (sub !== undefined) {
    const level = find(state.tree, sub)!.level + 1;
    return value ? addBlock(state, sub, `${"#".repeat(level)} ${value}`) : undefined;
  }
  const name = field ?? color;
  if (name === undefined) return undefined;
  const at = name.indexOf(":");
  const [path, key] = [name.slice(0, at), name.slice(at + 1)];
  if (key === "#") return setName(state, path, value.trim());
  if (key.startsWith("~")) return setBody(state, path, Number(key.slice(1)), value);
  const block = blocks(state.tree, schema).find((b) => b.path === path)!;
  const kind = findKey(block.part.keys, key)?.[1].is ?? "text";
  const written = block.node.settings.some((s) => s.key === key) ? key : spokenName(key, block.part.keys[key], language);
  return setValue(state, path, written, value.trim(), MANY.includes(kind));
}

export function act(state: FormState, action: string, path: string): string[] | undefined {
  if (action === "remove") return removeBlock(state, path);
  if (action !== "item") return undefined;
  const level = find(state.tree, path)!.level + 1;
  return addBlock(state, path, `${"#".repeat(level)} ${state.words.newItem}`);
}
