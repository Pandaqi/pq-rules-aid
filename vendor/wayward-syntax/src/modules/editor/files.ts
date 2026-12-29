export function fileName(title: string, extension: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "untitled"}${extension}`;
}

export function download(doc: Document, name: string, text: string): void {
  const view = doc.defaultView as Window & typeof globalThis;
  const url = view.URL.createObjectURL(new view.Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = doc.createElement("a");
  link.href = url;
  link.download = name;
  doc.body.append(link);
  link.click();
  link.remove();
  view.URL.revokeObjectURL(url);
}

export function readCopy(doc: Document, key: string): string | undefined {
  try {
    return doc.defaultView?.localStorage.getItem(`wayward-editor:${key}`) ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeCopy(doc: Document, key: string, text: string): void {
  try {
    doc.defaultView?.localStorage.setItem(`wayward-editor:${key}`, text);
  } catch {
    return;
  }
}
