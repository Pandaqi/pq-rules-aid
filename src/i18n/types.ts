export interface Messages {
  locale: string;
  dir: "ltr" | "rtl";
  /** Diagnostic templates, keyed by code. */
  codes: Record<string, string>;
  ui: {
    treeLabel: string;
    empty: string;
    errorCount: string;
    warningCount: string;
  };
}
