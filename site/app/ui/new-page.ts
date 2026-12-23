/** Make a tree from scratch: an almost empty tree with the editor open. */
import { RulesAid } from "../../../src/entries/index";
import { onLanguage, t } from "../i18n";
import { byId, currentLang } from "../shared";
import { currentTreeTheme } from "../theme";

/** The editor saves its draft under this key. */
const DRAFT_KEY = "pq-rules-aid:new";

function savedText(): string | undefined {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as { text?: string } | null;
    return draft?.text?.trim() ? draft.text : undefined;
  } catch {
    return undefined;
  }
}

export async function mountNew(): Promise<void> {
  const host = byId("pq-new");
  if (!host) return;
  const starter = `---\ntitle: ${t(currentLang(), "new.name")}\n---\n\n${t(currentLang(), "new.first")}\n`;
  const tree = new RulesAid(host, {
    text: savedText() ?? starter,
    locale: currentLang(),
    theme: currentTreeTheme(),
    direction: "down",
    height: "min(88vh, 720px)",
    persist: false,
  });
  onLanguage((next) => tree.setLocale(next));

  byId<HTMLButtonElement>("new-reset")?.addEventListener("click", () => {
    if (!window.confirm(t(currentLang(), "new.confirm"))) return;
    editor.destroy();
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Nothing was saved, so nothing to remove.
    }
    location.reload();
  });

  const { enableEditing } = await import("../../../src/entries/editor");
  const editor = enableEditing(tree, { docKey: "new", storage: true });
}
