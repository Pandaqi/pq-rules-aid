let idCounter = 0;

/** A document-unique id for aria-labelledby and ids inside one tree. */
export function uniqueId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

const SVG_NS = "http://www.w3.org/2000/svg";

export function svgIcon(
  document: Document,
  paths: readonly string[],
  className = "pq-control-icon",
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", className);
  for (const data of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", data);
    svg.append(path);
  }
  return svg;
}

export const TOOLBAR_ICONS: Record<string, string[]> = {
  tree: ["M12 4 V9", "M12 9 H6 V14", "M12 9 H18 V14", "M6 14 H6.01", "M18 14 H18.01"],
  list: ["M5 7 H19", "M5 12 H19", "M5 17 H19"],
  fit: ["M4 8 V4 H8", "M16 4 H20 V8", "M20 16 V20 H16", "M8 20 H4 V16", "M9 9 H15 V15 H9 Z"],
  zoomIn: ["M10 4 A6 6 0 1 0 10 16 A6 6 0 1 0 10 4", "M14.5 14.5 L21 21", "M10 7 V13", "M7 10 H13"],
  zoomOut: ["M10 4 A6 6 0 1 0 10 16 A6 6 0 1 0 10 4", "M14.5 14.5 L21 21", "M7 10 H13"],
  rotate: ["M20 7 A9 9 0 1 0 21 13", "M20 3 V7 H16"],
  fullscreen: ["M4 9 V4 H9", "M15 4 H20 V9", "M20 15 V20 H15", "M9 20 H4 V15"],
  settings: ["M4 7 H20", "M4 12 H20", "M4 17 H20", "M9 5 V9", "M16 10 V14", "M11 15 V19"],
  play: ["M8 5 L19 12 L8 19 Z"],
  plus: ["M12 5 V19", "M5 12 H19"],
  more: ["M5 12 H5.01", "M12 12 H12.01", "M19 12 H19.01"],
  stop: ["M7 7 H17 V17 H7 Z"],
  print: ["M7 8 V4 H17 V8", "M6 8 H18 V17 H6 Z", "M8 13 H16 V20 H8 Z"],
  close: ["M6 6 L18 18", "M18 6 L6 18"],
  back: ["M14 6 L8 12 L14 18"],
  restart: ["M4 12 A8 8 0 1 0 7 6", "M4 4 V9 H9"],
  check: ["M4 12 L9 17 L20 6"],
  link: ["M10 13 A4 4 0 0 0 16 13 L19 10 A4 4 0 0 0 13 4 L11 6", "M14 11 A4 4 0 0 0 8 11 L5 14 A4 4 0 0 0 11 20 L13 18"],
  search: ["M10 4 A6 6 0 1 0 10 16 A6 6 0 1 0 10 4", "M14.5 14.5 L21 21"],
  help: ["M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3", "M9.5 9 A2.5 2.5 0 0 1 12 6.5 C13.7 6.5 15 7.7 15 9.2 C15 11 12 11.6 12 14", "M12 17 H12.01"],
  voice: ["M4 9 H8 L13 5 V19 L8 15 H4 Z", "M16.5 8.5 A5 5 0 0 1 16.5 15.5", "M19 6 A8.5 8.5 0 0 1 19 18"],
};

export function controlButton(
  document: Document,
  label: string,
  icon: string | readonly string[],
  className = "pq-button",
): HTMLButtonElement {
  const button = h(document, "button", className);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.title = label;
  const paths = typeof icon === "string" ? TOOLBAR_ICONS[icon] : icon;
  if (paths) button.append(svgIcon(document, paths));
  const text = h(document, "span", "pq-control-label", label);
  button.append(text);
  return button;
}

export function setControlLabel(button: HTMLButtonElement, label: string): void {
  button.setAttribute("aria-label", label);
  button.title = label;
  const text = button.querySelector<HTMLElement>(".pq-control-label");
  if (text) text.textContent = label;
}

export function isTextField(target: EventTarget | null): boolean {
  // Duck-typed so the same check works in a browser, happy-dom and SSR: a
  // bare `instanceof Element` breaks where the DOM global is absent.
  if (!target || typeof target !== "object") return false;
  const element = target as {
    tagName?: unknown;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  };
  const tag = typeof element.tagName === "string" ? element.tagName.toLowerCase() : "";
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (element.getAttribute?.("contenteditable") === "true") return true;
  return !!element.closest?.("[contenteditable='true']");
}

export function escapeSelector(value: string): string {
  const escape = (globalThis as { CSS?: { escape?: (input: string) => string } }).CSS?.escape;
  if (escape) return escape(value);
  return value.replace(/["\\]/g, "\\$&");
}
