/** Automatic node IDs. Shared by the parser and the writer. */

export function slug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/g, "");
  return base || "node";
}

export function uniqueId(base: string, used: Set<string>): string {
  if (!used.has(base)) return base;
  let counter = 2;
  for (;;) {
    const suffix = `-${counter}`;
    const stem = base.slice(0, 32 - suffix.length).replace(/-+$/g, "");
    const candidate = `${stem}${suffix}`;
    if (!used.has(candidate)) return candidate;
    counter++;
  }
}
