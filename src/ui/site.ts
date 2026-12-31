/**
 * What a site may pass: language, display, motion and sound. What is passed,
 * the tree does not offer again. What is not passed stays the reader's choice.
 */
import type { RulesAid } from "./tree";

export const SITE_SETTINGS = ["lang", "display", "motion", "sound"] as const;

export interface SiteSettings {
  lang: string | null;
  display: string | null;
  motion: string | null;
  sound: string | null;
}

const ALLOWED: Record<string, string[]> = {
  display: ["dark", "light", "high-contrast"],
  motion: ["full", "still"],
  sound: ["on", "off"],
};

/** The old words of the motion attribute, as the words of a site. */
const OLD: Record<string, string> = { none: "still", reduced: "still" };

export function passedSettings(given: object): SiteSettings {
  const read = (name: (typeof SITE_SETTINGS)[number]): string | null => {
    const value = (given as Record<string, unknown>)[name];
    if (typeof value !== "string" || !value) return null;
    if (name === "lang") return value;
    const word = OLD[value] ?? value;
    return ALLOWED[name]!.includes(word) ? word : null;
  };
  return { lang: read("lang"), display: read("display"), motion: read("motion"), sound: read("sound") };
}

/** Hide the tree's own control for a setting the site already decides. */
function fix(element: HTMLElement, key: string, fixed: boolean): void {
  const found = element.querySelector<HTMLElement>(`[data-setting='${key}'], [data-fixed='${key}']`);
  if (!found) return;
  const field = found.closest<HTMLElement>(".pq-field") ?? found;
  field.hidden = fixed;
  found.toggleAttribute("data-fixed", false);
  if (fixed) {
    found.setAttribute("data-fixed", key);
    found.removeAttribute("data-setting");
  } else found.setAttribute("data-setting", key);
}

export function applySite(element: HTMLElement, tree: RulesAid, settings: SiteSettings): void {
  if (settings.lang && tree.messages.locale !== settings.lang.slice(0, 2)) tree.setLocale(settings.lang);
  if (settings.motion) tree.setSettings({ motion: settings.motion === "still" ? "none" : "full" });
  if (settings.sound === "off") tree.setVoice(false);
  if (settings.display) {
    element.setAttribute("data-pq-display", settings.display);
    element.style.colorScheme = settings.display === "light" ? "light" : settings.display === "dark" ? "dark" : "";
  } else {
    element.removeAttribute("data-pq-display");
    element.style.colorScheme = "";
  }
  fix(element, "motion", settings.motion !== null);
  fix(element, "locale", settings.lang !== null);
  const voice = element.querySelector<HTMLElement>("[data-action='voice']");
  if (voice && settings.sound === "off") voice.hidden = true;
}
