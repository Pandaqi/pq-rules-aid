import { mountAll } from "./auto";
import type { RulesAid } from "../presets/rules-aid";
import type { NodeId } from "../model/types";
import {
  RULEBOOK_SECTION,
  SECTION_HEADING,
  allSectionHeaders,
  findSection,
  headerForSection,
  headerFromClick,
  headingForSection,
  sectionFromNode,
  sectionIdOf,
} from "../model/rulebook";

export interface RulebookSection {
  id?: string;
  headingNode?: HTMLElement;
  node: HTMLElement;
}

/** The documented pq-rulebook surface. No dependency on its package. */
export interface RulebookAPI {
  node: HTMLElement;
  shell?: HTMLElement;
  getSections?: () => RulebookSection[];
  getSection?: (id: string) => RulebookSection | null;
}

interface RulebookGlobal {
  active?: RulebookAPI;
  all?: () => RulebookAPI[];
  get?: (idOrNode: string | Node) => RulebookAPI | null;
}

export interface RulebookOptions {
  api?: RulebookAPI;
  root?: ParentNode;
  /** Pan the tree to a node when its rulebook header is clicked. */
  follow?: boolean;
  /** Bind a node when its ID equals a section ID. Opt-in. */
  autoBind?: boolean;
  onError?: (error: Error) => void;
}

const BOUND_TREES = new WeakSet<RulesAid>();
const ROOTS = new WeakMap<
  HTMLElement,
  { trees: Set<RulesAid>; follow: boolean; bound: boolean }
>();

function globalApi(view?: Window | null): RulebookAPI | undefined {
  const scoped = view as (Window & { PQRulebook?: RulebookGlobal }) | null | undefined;
  const fromWindow = scoped?.PQRulebook;
  const fromGlobal = (globalThis as { PQRulebook?: RulebookGlobal }).PQRulebook;
  return (fromWindow ?? fromGlobal)?.active;
}

function sectionsOf(api: RulebookAPI): RulebookSection[] {
  try {
    const provided = api.getSections?.();
    if (Array.isArray(provided)) return provided.filter((section) => !!section?.node);
  } catch {
    // Fall through to the DOM contract.
  }
  return allSectionHeaders(api.node).map((header) => {
    const node = sectionFromNode(header) ?? header;
    const heading = headingForSection(node) ?? header;
    return {
      id: sectionIdOf(header, node),
      headingNode: heading,
      node,
    };
  });
}

function idOfSection(section: RulebookSection): string | undefined {
  return (
    section.id ??
    section.headingNode?.id ??
    section.node.getAttribute("data-section-id") ??
    undefined
  );
}

function reducedMotion(root: ParentNode): boolean {
  const view = (root as Node).ownerDocument?.defaultView;
  try {
    return !!view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function afterFrame(root: ParentNode, fn: () => void): void {
  const view = (root as Node).ownerDocument?.defaultView;
  if (view?.requestAnimationFrame) view.requestAnimationFrame(fn);
  else setTimeout(fn, 0);
}

/** Unfold the section and its folded ancestors, then scroll the heading in. */
function openSection(api: RulebookAPI, id: string): void {
  let section: RulebookSection | null = null;
  try {
    section = api.getSection?.(id) ?? null;
  } catch {
    section = null;
  }
  const found = section ?? {
    id,
    node: findSection(api.node, id) ?? api.node,
  };
  let node: HTMLElement | null = found.node;
  if (node === api.node) return;

  const seen = new Set<HTMLElement>();
  while (node && node !== api.node && !seen.has(node)) {
    seen.add(node);
    const wrapper: HTMLElement | null =
      sectionFromNode(node) ?? (node.matches(RULEBOOK_SECTION) ? node : null);
    if (wrapper) {
      const header = headerForSection(wrapper);
      if (header?.getAttribute("aria-expanded") === "false") header.click();
      node = wrapper.parentElement;
    } else {
      node = node.parentElement;
    }
  }

  afterFrame(api.node, () => {
    const heading =
      found.headingNode ??
      headingForSection(found.node) ??
      found.node.querySelector<HTMLElement>(SECTION_HEADING) ??
      findSection(api.node, id);
    if (!heading) return;
    try {
      heading.scrollIntoView({
        block: "center",
        behavior: reducedMotion(api.node) ? "auto" : "smooth",
      });
    } catch {
      heading.scrollIntoView();
    }
    heading.classList.add("is-rulebook-flash");
    setTimeout(() => heading.classList.remove("is-rulebook-flash"), 2000);
  });
}

function bindHeaderClicks(api: RulebookAPI, tree: RulesAid, follow: boolean): void {
  let record = ROOTS.get(api.node);
  if (!record) {
    record = { trees: new Set(), follow, bound: false };
    ROOTS.set(api.node, record);
  }
  record.trees.add(tree);
  record.follow = record.follow || follow;
  if (record.bound) return;
  record.bound = true;
  api.node.addEventListener("click", (event) => {
    const header = headerFromClick(event.target as Element | null);
    if (!header) return;
    const id = sectionIdOf(header, sectionFromNode(header));
    if (!id) return;
    const current = ROOTS.get(api.node);
    if (!current) return;
    for (const candidate of current.trees) {
      const nodes = candidate.highlightRule(id);
      if (current.follow && nodes[0]) {
        candidate.focusNode(nodes[0], { focus: false, smooth: true });
      }
    }
  });
}

/**
 * Mount every tree inside a pq-rulebook page and connect it to its sections.
 * The adapter is the only owner inside a rulebook; auto skips that subtree.
 */
export function mountRulebookTrees(options: RulebookOptions = {}): RulesAid[] {
  const view = (options.root as Node | undefined)?.ownerDocument?.defaultView;
  const api = options.api ?? globalApi(view);
  // Never fall back to the document: a tree outside the rulebook is a normal
  // page embed, and the adapter must wait for onReady.
  if (!api?.node) return [];

  const root = options.root ?? api.node;
  const onError = (error: unknown) => {
    options.onError?.(error instanceof Error ? error : new Error(String(error)));
  };

  for (const element of root.querySelectorAll<HTMLElement>("pq-rules-aid")) {
    element.setAttribute("data-rules-aid-force", "");
  }
  const trees = mountAll(root, { force: true, onError });
  for (const element of root.querySelectorAll<HTMLElement>("[data-pq-mounted]")) {
    element.setAttribute("data-mounted", "");
  }

  const sections = sectionsOf(api);
  const sectionIds = new Set(sections.map(idOfSection).filter((id): id is string => !!id));
  const currentHash = (): string => {
    const location = (root as Node).ownerDocument?.defaultView?.location;
    return location?.hash ? decodeURIComponent(location.hash.slice(1)) : "";
  };

  const bindLoadedDoc = (tree: RulesAid): void => {
    if (options.autoBind) {
      for (const node of tree.doc.nodes) {
        if (!tree.getRule(node.id) && sectionIds.has(node.id)) {
          tree.bindRule(node.id, node.id);
        }
      }
    }
    const hash = currentHash();
    if (hash && !hash.includes("/")) {
      const nodes: NodeId[] = tree.highlightRule(hash);
      if (options.follow && nodes[0]) tree.focusNode(nodes[0], { focus: false });
    }
  };

  for (const tree of trees) {
    if (!BOUND_TREES.has(tree)) {
      BOUND_TREES.add(tree);
      tree.on("nodeclick", ({ node }) => {
        const rule = tree.getRule(node.id);
        if (rule) openSection(api, rule);
      });
      tree.on("ruleclick", ({ rule }) => openSection(api, rule));
    }
    bindHeaderClicks(api, tree, options.follow === true);
    // `src` can finish after mount; bind and reveal again when the doc lands.
    bindLoadedDoc(tree);
    tree.on("change", () => bindLoadedDoc(tree));
  }

  return trees;
}
