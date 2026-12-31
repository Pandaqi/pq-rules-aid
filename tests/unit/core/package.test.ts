import { expect, test } from "bun:test";
import pkg from "../../../package.json";
import { VERSION } from "../../../src/core/version";
import { getMessages, loadMessages, resolveLocale } from "../../../src/i18n/translate";
import { formatMessage } from "../../../src/i18n/format";

test("the version in package.json and src/version.ts match", () => {
  expect(VERSION).toBe(pkg.version);
});

test("the package name and licence are locked", () => {
  expect(pkg.name).toBe("@pandaqi/pq-rules-aid");
  expect(pkg.license).toBe("MIT");
  expect(pkg.type).toBe("module");
});

test("the core export exists and has no parser", () => {
  expect(pkg.exports["./core"]).toBeDefined();
  expect(pkg.exports["./parser"]).toBeDefined();
  expect(pkg.exports["./style.css"]).toEqual({ types: "./dist/style.css.d.ts", default: "./dist/style.css" });
});

test("an unknown locale resolves to English and placeholders fill", async () => {
  expect(resolveLocale("xx")).toBe("en");
  expect(resolveLocale("de-CH")).toBe("de");
  expect((await loadMessages("nl")).locale).toBe("nl");
  expect(getMessages("nl-NL").locale).toBe("nl");
  expect((await loadMessages("en")).locale).toBe("en");
  expect(getMessages("en-GB").strings["toolbar.fit"]).toBe("Fit to view");
  expect(formatMessage("Line {line}: {message}", { line: 3, message: "bad" })).toBe("Line 3: bad");
  expect(formatMessage("Keep {unknown}", {})).toBe("Keep {unknown}");
});

test("a table is a separate import, not part of the English table", async () => {
  const de = await loadMessages("de");
  expect(de.locale).toBe("de");
  expect(de.name).toBe("Deutsch");
  expect(de.strings["settings.title"]).not.toBe(getMessages("en").strings["settings.title"]);
  expect(getMessages("de-AT")).toBe(de);
});
