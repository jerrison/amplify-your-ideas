// Intent (AYI-63, "Keep heatmap names in view while scrolling"): after the risk
// heatmap is scrolled down, sideways or both ways, the teammate headings stay
// at its top and the duty names stay at its left, with no cell painted over
// them, so a reader can always tell whose cell and which duty they are reading.

import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import Heatmap from "@/app/components/Heatmap";
import { demoMembers, demoRows, demoSummary } from "./heatmap-demo-team";

// A laptop window: the demo team's 12 teammates and 24 duties overflow the
// heatmap's box both ways at this size.
test.use({ viewport: { width: 1024, height: 640 } });

type Box = { top: number; bottom: number; left: number; right: number };
type Pinned = {
  text: string;
  box: Box;
  // Whether the topmost element at the middle of its visible part is inside it.
  onTop: boolean;
};
type Reading = {
  region: Box & { scrollTop: number; scrollLeft: number; scrollWidth: number; scrollHeight: number };
  corner: Pinned;
  headings: Pinned[];
  duties: Pinned[];
};

// Reads where the heading row and the duty column sit after a scroll. Only the
// parts a reader can see count: a heading the corner cell covers, or a duty
// row scrolled out of the box, is not expected in view.
async function scrollAndRead(page: Page, to: { top: number; left: number }): Promise<Reading> {
  return page.evaluate(async ({ top, left }) => {
    const region = document.querySelector<HTMLElement>('[role="region"][aria-label="Risk heatmap table"]')!;
    region.scrollTo({ top, left, behavior: "instant" });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    };
    const rb = box(region);
    const cornerCell = region.querySelector("thead th")!;
    const cb = box(cornerCell);
    const pinned = (el: Element, x0: number, x1: number, y0: number, y1: number) => {
      const hit = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
      return { text: (el.textContent ?? "").trim(), box: box(el), onTop: !!hit && el.contains(hit) };
    };

    const headings = [...region.querySelectorAll("thead th")].slice(1).flatMap((th) => {
      const b = box(th);
      const x0 = Math.max(b.left, cb.right);
      const x1 = Math.min(b.right, rb.right);
      return x1 - x0 >= 4 ? [pinned(th, x0, x1, b.top, b.bottom)] : [];
    });
    const duties = [...region.querySelectorAll('tbody th[scope="row"]')].flatMap((th) => {
      const b = box(th);
      const y0 = Math.max(b.top, cb.bottom);
      const y1 = Math.min(b.bottom, rb.bottom);
      return y1 - y0 >= 4 ? [pinned(th, b.left, b.right, y0, y1)] : [];
    });

    return {
      region: {
        ...rb,
        scrollTop: region.scrollTop,
        scrollLeft: region.scrollLeft,
        scrollWidth: region.scrollWidth,
        scrollHeight: region.scrollHeight,
      },
      corner: pinned(cornerCell, cb.left, cb.right, cb.top, cb.bottom),
      headings,
      duties,
    };
  }, to);
}

function expectHeadingsAtTop(reading: Reading) {
  expect(reading.headings.length).toBeGreaterThan(0);
  for (const heading of reading.headings) {
    expect.soft(heading.box.top, `${heading.text} sits at the box's top`).toBeCloseTo(reading.region.top, 0);
    expect.soft(heading.onTop, `${heading.text} is not painted over`).toBe(true);
  }
}

function expectDutiesAtLeft(reading: Reading) {
  expect(reading.duties.length).toBeGreaterThan(0);
  for (const duty of reading.duties) {
    expect.soft(duty.box.left, `${duty.text} sits at the box's left`).toBeCloseTo(reading.region.left, 0);
    expect.soft(duty.onTop, `${duty.text} is not painted over`).toBe(true);
  }
}

function expectCornerPinned(reading: Reading) {
  expect.soft(reading.corner.box.top).toBeCloseTo(reading.region.top, 0);
  expect.soft(reading.corner.box.left).toBeCloseTo(reading.region.left, 0);
  expect.soft(reading.corner.onTop, "the Critical duty heading is not painted over").toBe(true);
}

test.beforeEach(async ({ mount }) => {
  await mount(<Heatmap rows={demoRows} members={demoMembers} summary={demoSummary} />);
});

test("the demo team's heatmap overflows its box both ways", async ({ page }) => {
  const { region } = await scrollAndRead(page, { top: 0, left: 0 });
  expect(region.scrollHeight).toBeGreaterThan(region.bottom - region.top);
  expect(region.scrollWidth).toBeGreaterThan(region.right - region.left);
});

test("teammate headings stay at the top when the heatmap scrolls down", async ({ page }) => {
  const reading = await scrollAndRead(page, { top: 600, left: 0 });
  expect(reading.region.scrollTop).toBeGreaterThan(0);
  expectHeadingsAtTop(reading);
  expectCornerPinned(reading);
  expect(reading.headings[0].text).toContain("Dana Ruiz");
});

test("duty names stay at the left when the heatmap scrolls sideways", async ({ page }) => {
  const reading = await scrollAndRead(page, { top: 0, left: 600 });
  expect(reading.region.scrollLeft).toBeGreaterThan(0);
  expectDutiesAtLeft(reading);
  expectCornerPinned(reading);
  expect(reading.duties[0].text).toContain(demoRows[0].title);
});

test("headings and duty names both stay when the heatmap scrolls both ways", async ({ page }) => {
  const reading = await scrollAndRead(page, { top: 100_000, left: 100_000 });
  expect(reading.region.scrollTop).toBeGreaterThan(0);
  expect(reading.region.scrollLeft).toBeGreaterThan(0);
  expectHeadingsAtTop(reading);
  expectDutiesAtLeft(reading);
  expectCornerPinned(reading);
  expect(reading.headings.at(-1)?.text).toBe("Deputy");
  expect(reading.duties.at(-1)?.text).toContain(demoRows.at(-1)!.title);
});
