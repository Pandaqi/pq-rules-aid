import { describe, expect, test } from "bun:test";
import { en } from "../../../src/i18n/messages/en";
import { LOCALES, localeInfo } from "../../../src/i18n/registry";
import { getMessages, isMessagesLoaded, loadMessages } from "../../../src/i18n/translate";
import { PAGE_LOCALES, pageLoaders } from "../../../site/app/locales.generated";
import enPage from "../../../site/app/locales/en";

const placeholders = (value: string): string[] =>
  [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

function samePlaceholders(source: string, target: string): boolean {
  return placeholders(source).join(",") === placeholders(target).join(",");
}

describe("interface locales", () => {
  test("every shipped locale has a data file and a pickable name", () => {
    for (const code of LOCALES) {
      expect(localeInfo[code]?.name.length).toBeGreaterThan(0);
      expect(localeInfo[code]?.code).toBe(code);
    }
    expect(LOCALES).toContain("en");
    expect(LOCALES.length).toBeGreaterThanOrEqual(7);
  });

  test("every table has the same keys and placeholders as English", async () => {
    for (const code of LOCALES) {
      const table = await loadMessages(code);
      expect(table.locale).toBe(code);
      expect(getMessages(code)).toBe(table);
      expect(isMessagesLoaded(code)).toBe(true);
      expect(Object.keys(table.codes).sort()).toEqual(Object.keys(en.codes).sort());
      expect(Object.keys(table.strings).sort()).toEqual(Object.keys(en.strings).sort());
      expect(Object.keys(table.ui).sort()).toEqual(Object.keys(en.ui).sort());

      for (const key of Object.keys(en.codes)) {
        expect(samePlaceholders(en.codes[key], table.codes[key])).toBe(true);
      }
      for (const key of Object.keys(en.strings)) {
        expect(samePlaceholders(en.strings[key], table.strings[key])).toBe(true);
      }
      for (const key of Object.keys(en.ui)) {
        const source = en.ui[key as keyof typeof en.ui];
        const target = table.ui[key as keyof typeof table.ui];
        expect(samePlaceholders(source, target)).toBe(true);
      }
    }
  });

  test("a regional code uses its base language table", async () => {
    const de = await loadMessages("de");
    expect(getMessages("de-CH")).toBe(de);
  });
});

describe("gallery page locales", () => {
  test("every page table loads and matches the English keys", async () => {
    for (const locale of PAGE_LOCALES) {
      const loader = pageLoaders[locale.code];
      expect(loader).toBeFunction();
      const table = await loader();
      expect(table.code).toBe(locale.code);
      expect(table.name).toBe(locale.name);
      expect(Object.keys(table.strings).sort()).toEqual(Object.keys(enPage.strings).sort());
      for (const key of Object.keys(enPage.strings)) {
        expect(samePlaceholders(enPage.strings[key], table.strings[key])).toBe(true);
      }
    }
  });
});
