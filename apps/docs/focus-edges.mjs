import { afterEach, expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { pixels } from './state-marks.mjs';

// A computed outline can be completely hidden by an overflow boundary.
// Compare the same thumbnail with and without focus, along both centre lines.
async function thumbEdges(thumb) {
  const focused = await pixels(thumb);
  await userEvent.tab({ shift: true });
  expect(thumb.matches(':focus')).toBe(false);
  const plain = await pixels(thumb);
  const { width, height } = focused;
  expect([plain.width, plain.height]).toEqual([width, height]);
  function changed(x, y) {
    const i = 4 * (y * width + x);
    return [0, 1, 2].some((c) => Math.abs(focused.data[i + c] - plain.data[i + c]) >= 64);
  }
  const x = Math.floor(width / 2);
  const y = Math.floor(height / 2);
  const edge = [0, 1, 2, 3, 4, 5, 6];
  expect
    .soft([
      edge.some((i) => changed(i, y)),
      edge.some((i) => changed(width - 1 - i, y)),
      edge.some((i) => changed(x, i)),
      edge.some((i) => changed(x, height - 1 - i)),
    ])
    .toEqual([true, true, true, true]);
}

const cases = new Set([
  'overlays-dialog--with-form',
  'media-lightboxv2--deep-linked',
  'media-lightboxv2--filmstrip-side',
  'media-lightboxv2--windowed',
]);

afterEach(async ({ task }) => {
  const id = task.meta.storyId;
  if (!cases.has(id)) return;
  const { innerWidth, innerHeight } = window;
  try {
    await page.viewport(390, 800);
    await commands.forcedColors(false, 'light');
    const windowed = id === 'media-lightboxv2--windowed';
    const trigger = windowed
      ? 'button[data-media-id="frame-30"]'
      : 'button[aria-haspopup=dialog], button[data-media-id]';
    document.querySelector(trigger).click();
    const selector =
      id === 'overlays-dialog--with-form' ? '#src' : '[data-argus-thumb][data-selected]';
    await expect.poll(() => document.querySelector(selector)).toBeTruthy();
    for (const scheme of [null, 'light', 'dark']) {
      await commands.forcedColors(Boolean(scheme), scheme ?? 'light');
      expect(matchMedia('(forced-colors: active)').matches).toBe(Boolean(scheme));
      const target = document.querySelector(selector);
      for (let i = 0; i < 10; i++) {
        await userEvent.tab();
        if (target.matches(':focus-visible')) break;
      }
      expect(target.matches(':focus-visible')).toBe(true);
      if (target.matches('input')) {
        const body = target.closest('.overflow-y-auto');
        const box = body.getBoundingClientRect();
        const field = target.getBoundingClientRect();
        expect
          .soft(
            Math.min(
              field.left - box.left,
              box.right - field.right,
              field.top - box.top,
              box.bottom - field.bottom,
            ),
          )
          .toBeGreaterThanOrEqual(6);
        expect(body.scrollWidth).toBe(body.clientWidth);
      } else if (windowed) {
        expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
        expect(target.ariaLabel).toBe('Show Frame 31');
        expect(document.querySelectorAll('[data-argus-thumb]').length).toBeLessThan(64);
        const track = target.closest('[data-argus-filmstrip-track]');
        for (const [key, frame] of [
          ['End', 64],
          ['Home', 1],
        ]) {
          await userEvent.keyboard(`{${key}}`);
          // Let the scroll listener and the new window's snap points settle.
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          const thumb = document.querySelector(selector);
          expect(thumb.ariaLabel).toBe(`Show Frame ${frame}`);
          const box = track.getBoundingClientRect();
          const cell = thumb.getBoundingClientRect();
          expect(Math.min(cell.left - box.left, box.right - cell.right)).toBeGreaterThanOrEqual(0);
          expect(thumb.matches(':focus-visible')).toBe(true);
        }
        for (let frame = 2; frame <= 9; frame++) {
          await userEvent.keyboard('{ArrowRight}');
          await expect
            .poll(() => document.querySelector(`${selector}:focus-visible`)?.ariaLabel)
            .toBe(`Show Frame ${frame}`);
        }
        break;
      } else {
        await thumbEdges(target);
      }
    }
  } finally {
    await commands.forcedColors(false);
    await page.viewport(innerWidth, innerHeight);
  }
}, 20000);
