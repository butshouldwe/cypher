// Run from the repository root against a local Storybook (pnpm -C apps/docs dev).
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { after, test } from 'node:test';
import { chromium } from 'playwright';

const themes = globSync('packages/cypher/themes/*/tokens.json')
  .map((path) => path.split('/')[3])
  .sort();
assert(themes.length >= 25 && themes.includes('core') && themes.includes('field-systems'));
const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'en-US' });
const results = { selected: [], scores: [], retail: [], weekends: [], code: [] };

async function story(id, selector) {
  await page.goto(`http://127.0.0.1:6006/iframe.html?id=${id}&viewMode=story`);
  await page.locator(`#storybook-root ${selector}`).first().waitFor();
  await page.addStyleTag({ content: '* { transition: none !important }' });
}

async function useTheme(theme) {
  await page.evaluate(async (id) => {
    document.documentElement.dataset.theme = id;
    if (!getComputedStyle(document.body).getPropertyValue('--cy-code-fg'))
      throw new Error(`Missing theme styles: ${id}`);
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  }, theme);
}

// Paint the computed layers in sRGB, including the translucent range band.
function colors(element) {
  const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  function paint(color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  }
  function luminance([r, g, b]) {
    const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
  }
  const style = getComputedStyle(element);
  const opaque = paint(style.backgroundColor)[3] === 255;
  ctx.clearRect(0, 0, 1, 1);
  const layers = [];
  for (let node = element; node; node = node.parentElement)
    layers.unshift(getComputedStyle(node).backgroundColor);
  const bg = layers.map(paint).at(-1);
  if (bg[3] !== 255) throw new Error('Missing opaque backdrop');
  const fg = paint(style.color);
  const [low, high] = [luminance(bg), luminance(fg)].sort((a, b) => a - b);
  return { fg, bg, opaque, ratio: (high + 0.05) / (low + 0.05) };
}

async function selected() {
  const foreground = new Map();
  const day = (date) => page.getByRole('button', { name: new RegExp(`${date}, 2026`) });
  async function measure(date, state, onBand = false) {
    const button = day(date);
    await button.and(page.locator('button[data-selected]:not([aria-disabled])')).waitFor();
    assert.equal(
      await button.evaluate((el) => el.parentElement.hasAttribute('data-range-band')),
      onBand,
    );
    for (const theme of themes) {
      await useTheme(theme);
      const sample = await button.evaluate(colors);
      if (state === 'weekday') foreground.set(theme, sample.fg);
      results.selected.push({ theme, date, state, ...sample, expected: foreground.get(theme) });
    }
  }
  async function pick(date) {
    await day(date).click();
    await page.mouse.move(0, 0);
  }

  await story('complex-calendar--single', 'td button[data-selected]');
  await measure('July 14', 'weekday');
  for (const date of ['July 11', 'July 12']) {
    await pick(date);
    await measure(date, 'single');
    await day(date).hover();
    await measure(date, 'hover');
    await page.mouse.move(0, 0);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await day(date).and(page.locator(':focus-visible')).waitFor();
    await measure(date, 'focus');
  }
  for (const date of ['August 1', 'August 2', 'August 3']) {
    await pick(date);
    await measure(date, 'outside');
  }

  await story('complex-calendar--range', '[data-range-band]');
  for (const [start, end] of [
    ['July 11', 'July 19'],
    ['July 12', 'July 18'],
    ['July 25', 'August 2'],
  ]) {
    await pick(start);
    await measure(start, 'start');
    await pick(start);
    await measure(start, 'one-day');
    await pick(start);
    await pick(end);
    await measure(start, 'from', true);
    await measure(end, 'to', true);
  }
  await story('complex-date-picker--single', 'button');
  await page.getByRole('button', { name: 'Published on' }).click();
  await measure('March 22', 'picker');
}

async function parents() {
  await page.setViewportSize({ width: 1200, height: 900 });
  await story('experimental-relax-booking--snapshot-scorecard', '[role=meter] + span');
  await useTheme('core');
  return page
    .getByRole('meter')
    .first()
    .evaluate((meter) => {
      const root = meter.parentElement.parentElement.parentElement;
      // Remove the story's fixed width before testing shrink-to-fit parents.
      root.parentElement.removeAttribute('class');
      return [
        'width:600px',
        'display:flex;width:600px',
        'width:fit-content',
        'display:inline-flex',
        'display:grid;grid-template-columns:auto 1fr',
      ].map((css) => {
        root.parentElement.style.cssText = css;
        return root.getBoundingClientRect().width;
      });
    });
}

async function scores() {
  for (const standalone of [false, true]) {
    await story(
      `experimental-relax-booking--snapshot-${standalone ? 'scorecard' : 'stay-card'}`,
      '[role=meter] + span',
    );
    for (const width of [375, 390, 640, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of themes) {
        await useTheme(theme);
        const boxes = await page.getByRole('meter').evaluateAll((meters) =>
          meters.map((meter) => {
            const label = meter.previousElementSibling.getBoundingClientRect();
            const score = meter.nextElementSibling.getBoundingClientRect();
            return {
              label: label.left,
              top: label.top,
              score: score.right,
              track: meter.getBoundingClientRect().width,
              edge: meter.parentElement.getBoundingClientRect().right,
            };
          }),
        );
        assert.equal(boxes.length, 5);
        const columns = new Set(boxes.map((b) => b.label)).size;
        const overlap = Math.max(
          0,
          ...boxes.flatMap((b) =>
            boxes
              .filter((other) => other.top === b.top && other.label > b.label)
              .map((other) => b.score - other.label),
          ),
        );
        results.scores.push({ theme, width, standalone, columns, overlap, boxes });
      }
    }
  }
}

async function retail() {
  await story('experimental-relax-booking--snapshot-stay-card', 'article');
  const badge = page.getByText('Retail rate', { exact: true });
  for (const theme of themes) {
    await useTheme(theme);
    results.retail.push({ theme, ...(await badge.evaluate(colors)) });
  }
}

async function weekends() {
  await story('complex-calendar--range', '[data-range-band]');
  const days = page.locator(
    '[data-range-band] button[data-weekend]:not([aria-disabled=true]):not([data-outside])',
  );
  assert.equal(await days.count(), 3);
  for (const theme of themes) {
    await useTheme(theme);
    for (const day of await days.all()) {
      results.weekends.push({ theme, day: await day.innerText(), ...(await day.evaluate(colors)) });
    }
  }
}

async function code() {
  await story('content-prose--article', '.cy-prose');
  const article = page.locator('#storybook-root .cy-prose');
  await article.evaluate((node) => {
    node.innerHTML = `<h2>Using <code>fetch</code></h2>
      <p>Call <code>fetch()</code> with <strong><code>url</code></strong> and <mark><code>options</code></mark>.
      See <a href="#example"><code>Request</code></a>.</p>
      <table><tbody><tr><td><code>Response</code></td></tr></tbody></table>
      <blockquote>Check <code>status</code> first.</blockquote>
      <pre>let <code>ok = <span style="color:teal">true</span>;</code></pre>`;
  });
  for (const theme of themes) {
    await useTheme(theme);
    for (const context of [
      'p',
      'h2',
      'strong',
      'mark',
      'td',
      'blockquote',
      'a',
      'pre',
      'pre > code',
    ]) {
      const target = context.startsWith('pre') ? context : `${context} > code`;
      results.code.push({ theme, context, ...(await article.locator(target).evaluate(colors)) });
    }
    assert.equal(
      await article.locator('pre span').evaluate((el) => getComputedStyle(el).color),
      'rgb(0, 128, 128)',
    );
    assert.match(
      await article.locator('a').evaluate((el) => getComputedStyle(el).textDecorationLine),
      /underline/,
    );
  }
}

after(() => browser.close());
test('readability: standalone scorecard preserves intrinsic width', async () => {
  const widths = await parents();
  console.log(`parents: ${widths.join(', ')} px`);
  assert.deepEqual(widths, [600, 600, 264, 264, 264]);
});
for (const check of [selected, scores, retail, weekends, code]) {
  test(`readability: ${check.name}`, async () => {
    await check();
    const rows = results[check.name];
    const failures = rows.filter((row) =>
      check === scores
        ? row.overlap > 0 ||
          row.boxes.some((b) => b.score > b.edge || b.track <= 0) ||
          (row.standalone && row.columns !== (row.width >= 640 ? 2 : 1))
        : row.ratio < 4.5 ||
          (check === selected && row.fg.some((v, i) => v !== row.expected[i])) ||
          (check === retail && !row.opaque),
    );
    const worst =
      check === scores
        ? `${Math.max(...rows.map((r) => r.overlap))}px overlap`
        : `${Math.min(...rows.map((r) => r.ratio)).toFixed(2)}:1`;
    console.log(`${check.name}: ${failures.length}/${rows.length} failed; worst ${worst}`);
    assert.equal(failures.length, 0, JSON.stringify(failures[0]));
  });
}

// R3: a wide viewport can still contain a phone-sized picker.
test('ThemeSwitcher keeps every choice inside its container', async () => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await story('foundations-theme-switcher--full', '[role="group"]');
  const group = page.getByRole('group', { name: 'Theme' });
  assert.equal(await group.getByRole('button').count(), 10);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 768]) {
    const outside = await group.evaluate((el, size) => {
      const parent = el.parentElement;
      parent.style.cssText = `width: ${size}px; padding: 0`;
      const box = parent.getBoundingClientRect();
      return [...el.querySelectorAll('button')]
        .filter((button) => {
          const rect = button.getBoundingClientRect();
          return (
            !rect.width ||
            rect.left < box.left ||
            rect.right > box.right ||
            button.scrollWidth > button.clientWidth
          );
        })
        .map((button) => button.textContent);
    }, width);
    console.log(`picker ${width}: ${outside.length} choices outside`);
    assert.deepEqual(outside, []);
  }
});

test('ThemeSwitcher docs fit after the controls load', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(
    'http://127.0.0.1:6006/iframe.html?id=foundations-theme-switcher--docs&viewMode=docs',
  );
  await page.getByText('storageKey', { exact: true }).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log(`docs 375: ${width}px`);
  assert.equal(width, 375);
});
