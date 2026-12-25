import assert from 'node:assert/strict';
import { mkdtempDisposable } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import * as runner from './run.mjs';

const { capture, diffImages, inventory, watchStoryCompletion, withStorybook } = runner;

export async function checkLateMove() {
  const id = 'visual-regression-charts--snapshot';
  const theme = 'core';
  await using folder = await mkdtempDisposable(join(tmpdir(), 'late-move-'));
  const output = folder.path;
  const browser = await chromium.launch({
    args: runner.captureArgs ?? ['--disable-partial-raster'],
  });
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
        await runner.verifyFullPage?.(context);
        const page = await context.newPage();
        const { captures } = await inventory(page);
        const options = captures[id];
        const base = join(output, 'base.png');
        const head = join(output, 'head.png');
        await capture(page, 'base', id, theme, options, base);

        let attempts = 0;
        const move = async (shoot) => {
          attempts += 1;
          if (attempts !== 1) return shoot();
          // Change padding only inside the first screenshot. The two ends of
          // the interval can look identical even though the PNG is wrong.
          const cards = page.locator('[data-specimen] figure');
          const padding = () =>
            cards.evaluateAll((plots) =>
              plots.map((plot) => parseFloat(getComputedStyle(plot).paddingLeft)),
            );
          const before = await padding();
          const style = await page.addStyleTag({
            content: '[data-specimen] figure { padding-inline: 20px !important }',
          });
          const during = await padding();
          assert.equal(before.length, 5);
          assert.ok(before.every((width, index) => width > during[index]));
          const png = await shoot();
          await style.evaluate((node) => node.remove());
          const after = await padding();
          assert.deepEqual(after, before);
          console.log('padding', JSON.stringify({ before, during, after }));
          return png;
        };
        // Intercept the screenshot itself on both versions of the runner.
        const screenshot = page.screenshot.bind(page);
        page.screenshot = (options) => move(() => screenshot(options));
        const attach = context.newCDPSession.bind(context);
        context.newCDPSession = async (target) => {
          const client = await attach(target);
          const send = client.send.bind(client);
          client.send = (method, params) =>
            method === 'Page.captureScreenshot'
              ? move(() => send(method, params))
              : send(method, params);
          return client;
        };
        const retakes = [];
        const record = await capture(page, 'head', id, theme, options, head, retakes);
        const pixels = await diffImages(base, head, join(output, 'diff.png'));
        console.log(`${id} / ${theme}: ${attempts} attempts, ${pixels} diff pixels`);
        assert.equal(pixels, 0, 'unchanged Charts after a transient padding change');
        assert.equal(attempts, 2);
        assert.equal(retakes.length, 1);
        assert.ok(retakes[0].record.events.length > 0);
        assert.deepEqual(record.events, []);
      },
    );
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await checkLateMove();
