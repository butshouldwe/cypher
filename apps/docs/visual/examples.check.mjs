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

// R3: the static popups must expose the same inactive rows as the live controls.
for (const [id, role, name] of [
  ['complex-combobox', 'option', /retired-skill/iu],
  ['complex-select', 'option', /Eval runs/iu],
  ['complex-command-palette', 'option', /Archive workspace/iu],
  ['overlays-dropdown-menu', 'menuitem', /Retract/iu],
]) {
  for (const variant of ['snapshot', 'themes']) {
    test(`${id} ${variant} identifies disabled rows`, async () => {
      await openStory(`${id}--${variant}`);
      const rows = page.getByRole(role, { name, disabled: true });
      const count = await rows.count();
      console.log(`disabled ${id} ${variant}: ${count}`);
      assert.equal(count, variant === 'snapshot' ? 1 : 10);
    });
  }
}

for (const variant of ['states', 'snapshot']) {
  test(`Label ${variant} names a disabled field`, async () => {
    await openStory(`primitives-label--${variant}`);
    const count = await page
      .getByRole('textbox', { name: /Archived field/iu, disabled: true })
      .count();
    console.log(`disabled label ${variant}: ${count}`);
    assert.equal(count, 1);
  });
}
