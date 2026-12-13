/** One page-level dictionary for the gallery shell. */
export interface PageTable {
  code: string;
  /** The language name in that language. */
  name: string;
  strings: Record<string, string>;
  /** Gallery tags, keyed by the English tag in the template front matter. */
  tags?: Record<string, string>;
}
