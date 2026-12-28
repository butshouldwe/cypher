// Run with a local Storybook at port 6006 and the visual dependencies installed.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { chromium } from 'playwright';

const browser = await chromium.launch();
after(() => browser.close());
const page = await browser.newPage({
  viewport: { width: 375, height: 812 },
  reducedMotion: 'reduce',
});

async function openStory(id) {
  await page.goto(`http://127.0.0.1:6006/iframe.html?viewMode=story&id=${id}&globals=theme:core`);
  await page.locator('#storybook-root > *').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

// R3: a page can fit while its badges still break mid-word.
for (const id of [
  'primitives-badge--emphases',
  'primitives-card--mobile',
  'layout-aspect-ratio--ratios',
  'content-alert--tones',
  'content-alert--title-only',
  'content-alert--dismissible',
  'content-list--markers',
  'complex-table--default',
  'complex-table--sortable',
  'complex-table--financial',
  'complex-table--dense',
  'complex-table--empty',
  'complex-table--themes',
]) {
  test(`${id} fits a phone without splitting status words`, async () => {
    await openStory(id);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    const broken = await page
      .getByText(/^(accent|accepted|proposed|superseded)$/i)
      .evaluateAll((labels) =>
        labels
          .filter((label) => {
            const range = document.createRange();
            range.selectNodeContents(label);
            return new Set([...range.getClientRects()].map((rect) => rect.top)).size > 1;
          })
          .map((label) => label.textContent),
      );
    console.log(`phone ${id}: ${width}px, ${broken.length} broken`);
    assert.equal(width, 375);
    assert.deepEqual(broken, []);
  });
}
