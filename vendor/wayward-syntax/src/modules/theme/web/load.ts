export interface ThemeSource {
  readonly texts: readonly string[];
  readonly folders: readonly string[];
  readonly files: readonly string[];
}

export interface PlayTheme {
  readonly source: ThemeSource;
  readonly url?: (path: string) => string;
}

export interface Dressed {
  readonly css: string;
  readonly attributes: Readonly<Record<string, string>>;
}

export type ReadText = (path: string) => Promise<string | null>;

export interface Wearable {
  readonly ownerDocument: {
    createElement(name: "style"): {
      textContent: string | null;
      setAttribute(name: string, value: string): void;
      remove(): void;
    };
    readonly head: { appendChild(child: any): unknown };
  };
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

const CHAIN_LIMIT = 6;
const EXTENDS = /^extends\s*=>\s*(.+?)\s*$/m;
const THEME = /\.theme(?:[?#].*)?$/i;
const UP = /(^|\/)(?!\.\.(?:\/|$))[^/:]+\/\.\.(?:\/|$)/;
const MARK = "data-pq-theme";

export function themeFile(value: string, root = "themes/"): string {
  const wanted = value.trim();
  if (THEME.test(wanted)) return wanted;
  const folder = wanted.replace(/\/+$/, "");
  const name = folder.slice(folder.lastIndexOf("/") + 1);
  return `${wanted.includes("/") ? "" : root}${folder}/${name}.theme`;
}

function tidy(path: string): string {
  let out = path.replace(/(^|\/)(\.\/)+/g, "$1");
  while (UP.test(out)) out = out.replace(UP, "$1");
  return out.replace(/\/$/, "");
}

export function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}

export async function readTheme(
  value: string,
  read: ReadText,
  root = "themes/",
): Promise<ThemeSource | null> {
  const texts: string[] = [];
  const folders: string[] = [];
  const files: string[] = [];
  let path = themeFile(value, root);
  let folder = "";
  while (texts.length < CHAIN_LIMIT && !files.includes(path)) {
    const text = await read(path);
    if (text === null) break;
    texts.unshift(text);
    folders.unshift(folder);
    files.unshift(path);
    const parent = EXTENDS.exec(text)?.[1];
    if (parent === undefined) break;
    folder = tidy(`${folder === "" ? "" : `${folder}/`}${folderOf(parent)}`);
    path = tidy(`${folderOf(path)}${parent}`);
  }
  return texts.length === 0 ? null : { texts, folders, files };
}

export async function loadTheme(
  value: string,
  base: string,
  read: ReadText,
): Promise<PlayTheme | null> {
  const source = await readTheme(
    value.includes("/") ? `${base}${value}` : value,
    read,
    `${base}themes/`,
  );
  if (!source) return null;
  const folder = folderOf(source.files[source.files.length - 1]!);
  return { source, url: (path) => `${folder}${path}` };
}

let worn = 0;

export function wearOn(
  root: Wearable,
  prefix: string,
  dress: (selector: string) => Dressed,
): () => void {
  worn += 1;
  const id = String(worn);
  const dressed = dress(`${prefix}[${MARK}="${id}"]`);
  const style = root.ownerDocument.createElement("style");
  style.setAttribute(`${MARK}-style`, id);
  style.textContent = dressed.css;
  root.ownerDocument.head.appendChild(style);
  const attributes = { ...dressed.attributes, [MARK]: id };
  for (const [name, value] of Object.entries(attributes))
    root.setAttribute(name, value);
  return () => {
    style.remove();
    for (const name of Object.keys(attributes)) root.removeAttribute(name);
  };
}
