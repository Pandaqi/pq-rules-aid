import { describe, expect, test } from "bun:test";
import { cssPixels } from "../../../src/interact/diagram/core/css-length";

describe("theme token lengths", () => {
  test("rem and em become pixels", () => {
    expect(cssPixels("1.0625rem")).toBe(17);
    expect(cssPixels("1.5em", 20)).toBe(30);
    expect(cssPixels("16px")).toBe(16);
    expect(cssPixels("240")).toBe(240);
  });

  test("an empty or unreadable value leaves the default in charge", () => {
    expect(cssPixels("")).toBeUndefined();
    expect(cssPixels("auto")).toBeUndefined();
  });
});
