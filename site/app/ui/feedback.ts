/** The feedback dialog: email, copy and GitHub paths without a GitHub account. */
import { onLanguage, t } from "../i18n";
import { currentLang } from "../shared";

const EMAIL = "harmonize@pandaqi.com";
const REPO_ISSUES = "https://github.com/Pandaqi/pq-rules-aid/issues/new";

export function initFeedback(): void {
  const dialog = document.getElementById("feedback-dialog") as HTMLDialogElement | null;
  if (!dialog) return;
  const kind = dialog.querySelector<HTMLSelectElement>("#feedback-kind");
  const message = dialog.querySelector<HTMLTextAreaElement>("#feedback-message");
  const status = dialog.querySelector<HTMLElement>("#feedback-status");
  const send = dialog.querySelector<HTMLButtonElement>("#feedback-send");
  const copy = dialog.querySelector<HTMLButtonElement>("#feedback-copy");
  const github = dialog.querySelector<HTMLAnchorElement>("#feedback-github");
  const closeButton = dialog.querySelector<HTMLButtonElement>("[data-feedback-close]");
  let treeTitle = "";

  const setStatus = (text: string): void => {
    if (status) status.textContent = text;
  };
  const kindKey = (): string => kind?.value ?? "other";
  const contextLines = (): string[] => {
    const lines = [`Page: ${location.href}`, `Language: ${currentLang()}`];
    if (treeTitle) lines.push(`Tree: ${treeTitle}`);
    return lines;
  };
  const bodyText = (): string => {
    const text = message?.value.trim() ?? "";
    if (!text) return "";
    return [...contextLines(), "", text].join("\n");
  };
  const subject = (): string => {
    const kindName = t(currentLang(), `feedback.kind.${kindKey()}`);
    return `Rules Aid feedback - ${kindName}${treeTitle ? ` - ${treeTitle}` : ""}`;
  };
  const refreshGithub = (): void => {
    if (!github) return;
    const body = bodyText() || contextLines().join("\n");
    github.href = `${REPO_ISSUES}?title=${encodeURIComponent(subject())}&body=${encodeURIComponent(body)}`;
  };
  const open = (trigger?: HTMLElement): void => {
    treeTitle =
      trigger?.dataset.feedbackTree ??
      document.getElementById("pq-game-title")?.textContent?.trim() ??
      "";
    setStatus("");
    refreshGithub();
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    window.setTimeout(() => message?.focus(), 0);
  };
  const close = (): void => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };
  const requireMessage = (): string => {
    const body = bodyText();
    if (body) return body;
    setStatus(t(currentLang(), "feedback.empty"));
    message?.focus();
    return "";
  };
  const fallbackCopy = (): boolean => {
    if (!message) return false;
    message.focus();
    message.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  };

  document.addEventListener("click", (event) => {
    const trigger = (event.target as Element | null)?.closest<HTMLElement>("[data-feedback-open]");
    if (!trigger) return;
    event.preventDefault();
    open(trigger);
  });
  closeButton?.addEventListener("click", close);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  send?.addEventListener("click", () => {
    const body = requireMessage();
    if (!body) return;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(body)}`;
    setStatus(t(currentLang(), "feedback.sent"));
  });
  copy?.addEventListener("click", async () => {
    const body = requireMessage();
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
      setStatus(t(currentLang(), "feedback.copied"));
    } catch {
      const ok = fallbackCopy();
      setStatus(t(currentLang(), ok ? "feedback.copied" : "feedback.copyFailed"));
    }
  });
  kind?.addEventListener("change", () => {
    setStatus("");
    refreshGithub();
  });
  message?.addEventListener("input", () => {
    if (status?.textContent) setStatus("");
    refreshGithub();
  });
  onLanguage(() => {
    setStatus("");
    refreshGithub();
  });
}

