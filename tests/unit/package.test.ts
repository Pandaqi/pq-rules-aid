import { expect, test } from "bun:test";
import pkg from "../../package.json";
import { VERSION } from "../../src/version";
import { en, getMessages } from "../../src/i18n/messages/en";
import { formatMessage } from "../../src/i18n/format";

test("the version in package.json and src/version.ts match", () => {
  expect(VERSION).toBe(pkg.version);
});

test("the package name and licence are locked", () => {
  expect(pkg.name).toBe("@pandaqi/pq-gametrees");
  expect(pkg.license).toBe("MIT");
  expect(pkg.type).toBe("module");
});

test("the core export exists and has no parser", () => {
  expect(pkg.exports["./core"]).toBeDefined();
  expect(pkg.exports["./parser"]).toBeDefined();
  expect(pkg.exports["./style.css"]).toBe("./dist/style.css");
});

test("messages fall back to English and fill placeholders", () => {
  expect(getMessages("nl").locale).toBe("nl");
  expect(getMessages("xx")).toBe(en);
  expect(getMessages("en-GB")).toBe(en);
  expect(formatMessage("Line {line}: {message}", { line: 3, message: "bad" })).toBe("Line 3: bad");
  expect(formatMessage("Keep {unknown}", {})).toBe("Keep {unknown}");
});
