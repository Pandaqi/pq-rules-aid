/** Every pq-rulebook selector lives here; a DOM change is a one-file fix. */

export const RULEBOOK_CONTENT = "#rulebook-content";
export const RULEBOOK_SHELL = ".rulebook-shell";
export const RULEBOOK_SECTION = ".rulebook-section";
export const RULEBOOK_HEADER = ".rulebook-section-header";
export const SECTION_ID_ATTRIBUTE = "data-section-id";
export const SECTION_HEADING = "h1, h2, h3, h4, h5, h6";

export function sectionIdOf(header: Element | null, section?: Element | null): string | undefined {
  return (
    header?.getAttribute(SECTION_ID_ATTRIBUTE) ??
    section?.getAttribute(SECTION_ID_ATTRIBUTE) ??
    header?.id ??
    undefined
  );
}

/** The direct header of a section wrapper, not a nested section's header. */
export function headerForSection(section: Element): HTMLElement | null {
  for (const child of [...section.children]) {
    if (child.classList.contains(RULEBOOK_HEADER.slice(1))) return child as HTMLElement;
  }
  return section.querySelector<HTMLElement>(`:scope > ${RULEBOOK_HEADER}`);
}

export function sectionFromNode(node: Element | null): HTMLElement | null {
  return node?.closest<HTMLElement>(RULEBOOK_SECTION) ?? null;
}

export function headerFromClick(target: Element | null): HTMLElement | null {
  return target?.closest<HTMLElement>(RULEBOOK_HEADER) ?? null;
}

export function findSection(root: ParentNode, id: string): HTMLElement | null {
  const headers = root.querySelectorAll<HTMLElement>(`${RULEBOOK_HEADER}[${SECTION_ID_ATTRIBUTE}]`);
  for (const header of headers) {
    if (header.getAttribute(SECTION_ID_ATTRIBUTE) === id) {
      return sectionFromNode(header) ?? header;
    }
  }
  return null;
}

export function allSectionHeaders(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`${RULEBOOK_HEADER}[${SECTION_ID_ATTRIBUTE}]`)];
}

export function headingForSection(section: Element | null): HTMLElement | null {
  if (!section) return null;
  return (
    section.querySelector<HTMLElement>(SECTION_HEADING) ??
    headerForSection(section)?.querySelector<HTMLElement>(SECTION_HEADING) ??
    headerForSection(section)
  );
}
