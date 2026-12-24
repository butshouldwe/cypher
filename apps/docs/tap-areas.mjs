import { afterEach, expect } from 'vitest';
import { commands, page } from 'vitest/browser';

const cases = new Map([
  ['complex-data-table--sorted-and-sticky', ['th button', 4]],
  ['ai-chat-kit--composer', ['button[aria-label^="Remove "]', 1]],
  ['stretch-data-input--tags', ['button[aria-label^="Remove "]', 2]],
  ['stretch-data-input--intake', ['button[aria-label^="Remove "]', 3]],
  [
    'stretch-media-maps--atlas',
    ['button[aria-label^="Marker:"],button[aria-label^="Cluster of"]', 3],
  ],
  ['stretch-data-input--verdict', ['[role=radio]', 5]],
  ['stretch-data-input--schedule', ['button:not([aria-label],[aria-pressed])', 4]],
  ['stretch-data-input--swatch', ['input[type=range]', 1]],
  ['stretch-media-maps--video', ['input[type=range]', 1]],
  ['stretch-media-maps--audio', ['input[type=range]', 1]],
  ['content-teaching--elements', ['figcaption button', 1]],
  ['ai-surfaces--diff', ['figcaption button', 1]],
  ['content-truncation-tooltip--clipped', ['button', 1]],
]);

// Walk both axes through the control. Counting only contiguous hits includes
// invisible extensions but not pixels claimed by a neighbour or a scroll box.
function measure(control) {
  control.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  const { x, y, width, height } = control.getBoundingClientRect();
  const hits = (dx, dy) =>
    control.contains(document.elementFromPoint(x + width / 2 + dx, y + height / 2 + dy));
  const min = parseFloat(getComputedStyle(control).getPropertyValue('--cy-target-min'));
  const reach = (dx, dy) => {
    let n = 0;
    while (n < min && hits((n + 1) * dx, (n + 1) * dy)) n++;
    return n;
  };
  expect(hits(0, 0)).toBe(true);
  return { width: 1 + reach(-1, 0) + reach(1, 0), height: 1 + reach(0, -1) + reach(0, 1), min };
}

// Narrow the map until the two western targets intersect. DOM order must
// not decide which marker owns the overlap, even after a resize.
async function checkNeighbours() {
  const map = document.querySelector('svg[aria-label="Map"]');
  const frame = map.parentElement.parentElement;
  const width = frame.style.width;
  try {
    frame.style.width = '200px';
    await expect.poll(() => map.getBoundingClientRect().width).toBe(200);
    const pins = [...map.parentElement.querySelectorAll('button')];
    pins[0].scrollIntoView({ inline: 'center', block: 'center', behavior: 'instant' });
    const [a, b] = pins.map((pin) => {
      const box = pin.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    const mid = (a.x + b.x) / 2;
    for (const [index, dx] of [-2, 2].entries()) {
      const hit = document.elementFromPoint(mid + dx, (a.y + b.y) / 2);
      expect(hit?.closest('button')).toBe(pins[index]);
    }
    for (const pin of pins) {
      const area = measure(pin);
      expect(Math.min(area.width, area.height)).toBeGreaterThanOrEqual(24);
    }
  } finally {
    frame.style.width = width;
  }
}

// A disabled score and a line without a visible action have no tap target.
// Compare with the mouse layout at the same width, including every star.
const staticCases = new Map([
  ['stretch-data-input--read-only-verdict', ['[role=radiogroup], [role=radio]:disabled', 6]],
  ['content-truncation-tooltip--fits', ['div[title]:has(> button)', 1]],
]);

afterEach(async ({ task }) => {
  const passive = staticCases.get(task.meta.storyId);
  const spec = passive ?? cases.get(task.meta.storyId);
  if (!spec) return;
  const [selector, count] = spec;
  const { innerWidth, innerHeight } = window;
  const root = document.documentElement;
  const theme = root.dataset.theme;
  const touch = commands.touchPointer;
  try {
    await page.viewport(390, 844);
    expect(window.innerWidth).toBe(390);
    if (passive) {
      const boxes = () =>
        [...document.querySelectorAll(selector)].map((element) => {
          const { width, height } = element.getBoundingClientRect();
          return [width, height];
        });
      await document.fonts.ready;
      expect(matchMedia('(pointer: fine)').matches).toBe(true);
      const mouse = boxes();
      expect(mouse).toHaveLength(count);
      await touch(true);
      expect(matchMedia('(pointer: coarse)').matches).toBe(true);
      expect(boxes()).toEqual(mouse);
      return;
    }
    await touch(true);
    expect(matchMedia('(pointer: coarse)').matches).toBe(true);
    for (const name of ['cypher', 'daydream']) {
      root.dataset.theme = name;
      await document.fonts.ready;
      const controls = () =>
        [...document.querySelectorAll(selector)].filter((el) =>
          el.checkVisibility({ visibilityProperty: true }),
        );
      await expect.poll(controls).toHaveLength(count);
      for (const control of controls()) {
        const { width, height, min } = measure(control);
        if (control.matches('[aria-label^="Remove "]')) {
          const range = document.createRange();
          const row = control.closest('li') ?? control.parentElement;
          range.selectNodeContents(row.querySelector('span') ?? row.firstChild);
          const box = range.getBoundingClientRect();
          expect(box.width).toBeGreaterThan(0);
          expect(
            document.elementFromPoint(box.right - 1, box.y + box.height / 2)?.closest('button'),
          ).toBeNull();
        }
        expect(Math.min(width, height), `${name}: ${width} × ${height}`).toBeGreaterThanOrEqual(
          min,
        );
      }
    }
    if (task.meta.storyId === 'stretch-media-maps--atlas') await checkNeighbours();
  } finally {
    root.dataset.theme = theme;
    await touch(false);
    await page.viewport(innerWidth, innerHeight);
  }
});
