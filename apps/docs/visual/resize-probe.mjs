import assert from 'node:assert/strict';
import { mkdtempDisposable } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import {
  capture,
  captureArgs,
  verifyFullPage,
  diffImages,
  inventory,
  watchStoryCompletion,
  withStorybook,
} from './run.mjs';

// Hold the narrow padding just through the first measurement. Release it
// before capture. Stretch the 300 ms debounce on this page only so a slow
// screenshot cannot accidentally outrun the pending redraw.
function traceResize(force) {
  if (force) {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...args) => schedule(fn, ms === 300 ? 1200 : ms, ...args);
  }
  const trace = [];
  const style = document.createElement('style');
  style.textContent = '[data-specimen] figure { padding-inline: 1.25rem !important }';
  let last;
  function record(event) {
    const cards = [...document.querySelectorAll('[data-specimen] figure')];
    const padding = cards.map((card) => parseFloat(getComputedStyle(card).paddingLeft));
    const inner = cards.map((card, i) => card.clientWidth - 2 * padding[i]);
    const drawn = cards.map(
      (card) => card.querySelector('svg[role="img"]')?.width.baseVal.value ?? null,
    );
    const key = JSON.stringify([padding, inner, drawn]);
    if (key !== last || event !== 'frame') {
      trace.push({ ms: Math.round(performance.now()), event, padding, inner, drawn });
      last = key;
    }
    return drawn.length === 5 && drawn.every(Boolean);
  }
  const observer = new MutationObserver(() => {
    if (!document.head) return;
    if (force && !style.isConnected) document.head.append(style);
    if (!document.querySelector('[data-specimen]')) return;
    if (!record('frame')) return;
    observer.disconnect();
    if (force) {
      style.remove();
      record('release padding');
    }
  });
  observer.observe(document, { childList: true, subtree: true });
  function frame() {
    record('frame');
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.plotsAligned = () => {
    if (!record('frame')) return false;
    const { drawn, inner } = trace.at(-1);
    return drawn.every((width, i) => width === inner[i]);
  };
  window.resizeTrace = (event) => {
    record(event);
    return trace;
  };
}

export async function checkResize() {
  const id = 'visual-regression-charts--snapshot';
  const theme = 'teaching';
  await using folder = await mkdtempDisposable(join(tmpdir(), 'resize-'));
  const output = folder.path;
  const browser = await chromium.launch({ args: captureArgs });
  try {
    await withStorybook(
      join(import.meta.dirname, '../../..'),
      join(output, 'storybook.log'),
      async () => {
        const context = await browser.newContext({
          viewport: { width: 1200, height: 900 },
          reducedMotion: 'reduce',
          locale: 'en-US',
          timezoneId: 'UTC',
        });
        await context.addInitScript(watchStoryCompletion);
        await verifyFullPage(context);
        const page = await context.newPage();
        const { captures } = await inventory(page);
        const options = captures[id];
        const base = join(output, 'base.png');
        const head = join(output, 'head.png');
        await page.addInitScript(traceResize, false);
        await capture(page, 'base', id, theme, { ...options, delay: 650 }, base);
        const reference = await page.evaluate(() => window.resizeTrace('picture'));
        console.log('reference', JSON.stringify(reference));
        const forced = await context.newPage();
        await forced.addInitScript(traceResize, true);
        await capture(forced, 'head', id, theme, options, head);
        const trace = await forced.evaluate(() => window.resizeTrace('picture'));
        console.log('forced', JSON.stringify(trace));
        // Observe the trailing draw without taking a second picture.
        await forced.waitForFunction(() => window.plotsAligned());
        const recovery = await forced.evaluate(() => window.resizeTrace('aligned'));
        console.log('after picture', JSON.stringify(recovery.slice(trace.length)));
        const release = trace.find((row) => row.event === 'release padding');
        assert.ok(
          release && release.drawn.every((width, i) => width > release.inner[i]),
          'resize not exercised',
        );
        assert.deepEqual(release.inner, reference.at(-1).drawn);
        const pixels = await diffImages(base, head, join(output, 'diff.png'));
        console.log(`${id} / ${theme}: ${pixels} diff pixels`);
        assert.equal(pixels, 0, 'unchanged Charts after resize');
        assert.deepEqual(trace.at(-1).drawn, release.inner);
      },
    );
  } finally {
    await browser.close();
  }
}
