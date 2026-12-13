export interface Messages {
  locale: string;
  /** The language name in that language, for the picker. */
  name: string;
  dir: "ltr" | "rtl";
  /** Diagnostic templates, keyed by code. */
  codes: Record<string, string>;
  /**
   * UI text. `strings` uses stable dotted keys so a host can replace one
   * string without rebuilding the whole interface. `ui` keeps the M3 keys for
   * older hosts and for the print helper.
   */
  strings: Record<string, string>;
  ui: {
    treeLabel: string;
    empty: string;
    errorCount: string;
    warningCount: string;
    printHint: string;
    pngBlocked: string;
  };
}
