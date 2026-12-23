import { afterAll, beforeAll, expect, test } from "bun:test";
import { collectProblems, createInteractionHarness } from "./interaction-harness";

const harness = createInteractionHarness();
beforeAll(() => harness.start());
afterAll(() => harness.stop());

test("read mode traces a path, the detail card, and the list view", { timeout: 15000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('.pq-node[data-node-id="seven"]').click();
  expect(await page.locator('.pq-node[data-node-id="seven"]').getAttribute("class")).toContain(
    "is-selected",
  );
  expect(await page.locator(".pq-node.is-path").count()).toBe(3);
  expect(await page.locator(".pq-node.is-dim").count()).toBe(14);
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);
  expect(await page.locator(".pq-detail h2").textContent()).toBe("Rolled a 7?");
  expect(await page.locator(".pq-detail-path-item").allTextContents()).toEqual([
    "Your turn begins",
    "Roll the dice",
    "Rolled a 7?",
  ]);
  expect(await page.locator(".pq-outcome").first().getAttribute("aria-label")).toContain("yes");

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector(".pq-detail")?.hasAttribute("hidden"));
  expect(await page.locator(".pq-detail").isHidden()).toBe(true);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelectorAll(".pq-node.is-selected").length === 0);
  expect(await page.locator(".pq-node.is-selected").count()).toBe(0);

  await page.locator('[data-action="view-list"]').click();
  expect(await page.locator(".pq-list").getAttribute("aria-hidden")).toBe("false");
  expect(await page.locator(".pq-canvas").getAttribute("aria-hidden")).toBe("true");
  await page.locator('.pq-outline-row[data-node-id="seven"]').click();
  expect(await page.locator('.pq-outline-row[data-node-id="seven"]').getAttribute("aria-current")).toBe(
    "true",
  );
  await page.locator('[data-action="view-tree"]').click();
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.nodeId)).toBe(
    "seven",
  );

  expect(problems).toEqual([]);
  await page.close();
});

test("walk mode advances, backs up, restarts and exits", { timeout: 15000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('[data-action="play"]').click();
  expect(await page.locator(".pq-walk").isVisible()).toBe(true);
  expect(await page.locator(".pq-node.is-current").count()).toBe(1);
  expect(await page.locator(".pq-walk-choice").allTextContents()).toEqual([
    "Roll the dice",
    "Take one action",
    "End your turn",
  ]);

  await page.locator(".pq-walk-choice", { hasText: "Roll the dice" }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Roll the dice");

  // Enter on a one-choice current node advances instead of opening a card.
  await page.locator('.pq-node[data-node-id="roll"]').focus();
  await page.keyboard.press("Enter");
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Rolled a 7?");
  expect(await page.locator(".pq-walk-current .pq-kind-badge").textContent()).toBe("Decision");
  expect(await page.locator(".pq-detail").isHidden()).toBe(true);

  // A node that is not an outgoing choice must not overwrite the walk path.
  // The current step stays visible while the rest of the tree may pan away.
  await page.waitForTimeout(250);
  await page.locator('.pq-node[data-node-id="seven"]').click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Rolled a 7?");

  await page.getByRole("button", { name: "Back", exact: true }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Roll the dice");
  await page.getByRole("button", { name: "Start over", exact: true }).click();
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Your turn begins");
  await page.keyboard.press("Escape");
  expect(await page.locator(".pq-walk").isVisible()).toBe(true);
  expect(await page.locator(".pq-walk-title").textContent()).toBe("Your turn begins");
  await page.getByRole("button", { name: "Exit walk", exact: true }).click();
  expect(await page.locator(".pq-walk").isHidden()).toBe(true);
  expect(await page.locator(".pq-node.is-selected").count()).toBe(1);

  expect(problems).toEqual([]);
  await page.close();
});

test("keyboard navigation, rotation, zoom and roving tabindex", { timeout: 15000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  expect(await page.locator('.pq-node[tabindex="0"]').count()).toBe(1);
  await page.locator('.pq-node[data-node-id="turn"]').focus();
  await page.keyboard.press("Enter");
  expect(await page.locator(".pq-node.is-selected").count()).toBe(1);
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);

  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  const next = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.nodeId);
  expect(next).toBeTruthy();
  expect(next).not.toBe("turn");

  const direction = await page.locator("pq-rules-aid").getAttribute("data-direction");
  await page.keyboard.press("r");
  expect(await page.locator("pq-rules-aid").getAttribute("data-direction")).not.toBe(direction);
  expect(
    await page.locator('.pq-node[data-node-id="turn"]').getAttribute("transform"),
  ).not.toContain("rotate");

  const before = await page.locator(".pq-viewport").getAttribute("transform");
  await page.locator(".pq-canvas").hover();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -160);
  await page.keyboard.up("Control");
  await page.waitForTimeout(80);
  expect(await page.locator(".pq-viewport").getAttribute("transform")).not.toBe(before);

  // Rotate after a manual zoom must fit the new layout.
  const directionBefore = await page.locator("pq-rules-aid").getAttribute("data-direction");
  await page.locator('[data-action="more"]').click();
  await page.locator('[data-action="rotate"]').click();
  expect(await page.locator("pq-rules-aid").getAttribute("data-direction")).not.toBe(directionBefore);
  await page.waitForTimeout(80);
  const zoomAfterRotate = await page.evaluate(() => {
    const tree = (document.querySelector("pq-rules-aid") as unknown as { tree: any }).tree;
    return tree?.zoom as number;
  });
  const fitZoom = await page.evaluate(() => {
    const tree = (document.querySelector("pq-rules-aid") as unknown as { tree: any }).tree;
    const bounds = tree.layoutResult.bounds;
    const canvas = document.querySelector(".pq-canvas") as HTMLElement;
    return Math.min(canvas.clientWidth / Math.max(1, bounds.w), canvas.clientHeight / Math.max(1, bounds.h), 1);
  });
  expect(Math.abs(zoomAfterRotate - fitZoom)).toBeLessThan(0.001);

  const prevented = await page.evaluate(() => {
    const canvas = document.querySelector(".pq-canvas")!;
    const event = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
    canvas.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);

  expect(problems).toEqual([]);
  await page.close();
});

test("display settings change the layout and persist, then reset", { timeout: 20000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  await page.locator('[data-action="more"]').click();
  await page.locator('[data-action="settings"]').click();
  expect(await page.locator(".pq-settings").isVisible()).toBe(true);
  await page.locator('[data-setting="fontSize"]').evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = "20";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForTimeout(250);
  expect(
    await page.locator("pq-rules-aid").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("20px");

  const overlaps = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".pq-node-shape")].map((shape) =>
      (shape as SVGGraphicsElement).getBoundingClientRect(),
    );
    let count = 0;
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        if (
          boxes[a].left < boxes[b].right &&
          boxes[b].left < boxes[a].right &&
          boxes[a].top < boxes[b].bottom &&
          boxes[b].top < boxes[a].bottom
        ) {
          count++;
          void a;
          void b;
        }
      }
    }
    return count;
  });
  expect(overlaps).toBe(0);

  await page.reload();
  await page.waitForSelector('.pq-node[data-node-id="turn"]');
  expect(
    await page.locator("pq-rules-aid").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("20px");

  await page.locator('[data-action="more"]').click();
  await page.locator('[data-action="settings"]').click();
  await page.locator(".pq-settings-actions button").click();
  expect(
    await page.locator("pq-rules-aid").evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--pq-tree-font-size").trim(),
    ),
  ).toBe("15px");

  expect(problems).toEqual([]);
  await page.close();
});

test("the detail floats above 520px and is a sheet below it", { timeout: 15000 }, async () => {
  const wide = await harness.newPage({ viewport: { width: 600, height: 800 } });
  await wide.goto(harness.url("/examples/basic.html"));
  await wide.waitForSelector('.pq-node[data-node-id="turn"]');
  await wide.locator('.pq-node[data-node-id="turn"]').click();
  expect(await wide.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position)).toBe(
    "absolute",
  );
  await wide.close();

  const narrow = await harness.newPage({ viewport: { width: 480, height: 800 } });
  await narrow.goto(harness.url("/examples/basic.html"));
  await narrow.waitForSelector('.pq-node[data-node-id="turn"]');
  await narrow.locator('.pq-node[data-node-id="turn"]').click();
  expect(await narrow.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position)).toBe(
    "fixed",
  );
  await narrow.close();
});

test("the layout stays usable at 320px and the detail is a sheet", { timeout: 15000 }, async () => {
  const page = await harness.newPage({ viewport: { width: 320, height: 800 } });
  const problems = collectProblems(page);
  await page.goto(harness.url("/examples/basic.html"));
  await page.waitForSelector('.pq-node[data-node-id="turn"]');

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);
  expect(await page.locator("pq-rules-aid").getAttribute("data-narrow")).toBe("");
  expect(
    await page.locator(".pq-toolbar .pq-control-label").first().evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 1 || box.height > 1;
    }),
  ).toBe(false);

  await page.locator('.pq-node[data-node-id="turn"]').click();
  expect(await page.locator(".pq-detail").isVisible()).toBe(true);
  const position = await page.locator(".pq-detail").evaluate((element) => getComputedStyle(element).position);
  expect(position).toBe("fixed");

  expect(problems).toEqual([]);
  await page.close();
});

