import { afterEach, expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// Compare the same box twice, not two labels with different text. Ignore
// antialiasing noise: require at least 16 pixels changing by 64/255 or more.
export async function pixels(element) {
  const image = new Image();
  image.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, image.width, image.height);
}

function changed(before, after, label) {
  expect([after.width, after.height]).toEqual([before.width, before.height]);
  let count = 0;
  for (let i = 0; i < before.data.length; i += 4) {
    if ([0, 1, 2].some((c) => Math.abs(after.data[i + c] - before.data[i + c]) >= 64)) count++;
  }
  expect.soft(count, label).toBeGreaterThanOrEqual(16);
}

async function controls(scheme) {
  const groups = document.querySelectorAll('fieldset');
  expect(groups).toHaveLength(2);
  const targets = {
    Switch: '[role=switch]',
    RadioGroup: '[role=radio]',
    Tabs: '[role=tablist]',
    Rating: '[aria-label="Rating"]',
  };
  const boxes = new Map();
  for (const group of groups) {
    for (const [name, selector] of Object.entries(targets)) {
      boxes.set(
        `${scheme} ${group.querySelector('legend').textContent} ${name}`,
        group.querySelector(selector),
      );
    }
  }
  async function capture() {
    document.activeElement.blur();
    const shots = new Map();
    for (const [name, box] of boxes) shots.set(name, await pixels(box));
    return shots;
  }
  const before = await capture();
  const enabled = groups[0];
  await userEvent.click(enabled.querySelector('[role=switch]'));
  await userEvent.click(enabled.querySelector('[role=radio][aria-checked=false]'));
  await userEvent.click(enabled.querySelector('[role=tab][aria-selected=false]'));
  await userEvent.click(
    enabled.querySelector('[aria-label="Rating"] [aria-checked=true]').nextElementSibling,
  );
  await userEvent.hover(enabled.querySelector('legend'));
  const after = await capture();
  for (const [name, shot] of before) {
    changed(shot, after.get(name), name);
  }
}

async function highlight(id, scheme) {
  const dropdown = id === 'overlays-dropdown-menu--mobile';
  if (scheme === 'light' && id !== 'complex-command-palette--minimal') {
    // Open by pointer: scripted or keyboard opens can leave a focus ring
    // that masks a missing highlight when the mouse moves to another row.
    const trigger = document.querySelector(dropdown ? '[aria-haspopup=menu]' : '[role=combobox]');
    await userEvent.click(trigger);
    if (id === 'complex-autocomplete--default') await userEvent.type(trigger, 'L');
  }
  const rows = () => document.querySelectorAll(dropdown ? '[role=menuitem]' : '[role=option]');
  await expect.poll(() => rows().length).toBeGreaterThan(1);
  const [first, second] = rows();
  await userEvent.hover(first);
  expect(first.hasAttribute('data-highlighted')).toBe(true);
  expect(second.matches(':focus-visible')).toBe(false);
  const before = await pixels(second);
  await userEvent.hover(second);
  expect(second.hasAttribute('data-highlighted')).toBe(true);
  expect(second.matches(':focus-visible')).toBe(false);
  changed(before, await pixels(second), `${scheme} ${id}`);
}

async function menu(scheme) {
  const [first, second] = document.querySelectorAll('[role=menuitemradio]');
  await userEvent.hover(first);
  const before = await pixels(first.firstElementChild);
  await userEvent.click(second.matches('[aria-checked=true]') ? first : second);
  await userEvent.hover(first);
  changed(before, await pixels(first.firstElementChild), `${scheme} menu radio`);
}

const cases = new Map([
  ['visual-regression-choice-controls--state-marks', controls],
  ['overlays-dropdown-menu--selections', menu],
  ...[
    'overlays-dropdown-menu--mobile',
    'complex-combobox--default',
    'complex-autocomplete--default',
    'complex-select--default',
    'complex-command-palette--minimal',
  ].map((id) => [id, (scheme) => highlight(id, scheme)]),
]);

afterEach(async ({ task }) => {
  const check = cases.get(task.meta.storyId);
  if (!check) return;
  try {
    // A forced-colors border can paint a dot that collapses in ordinary colors.
    if (check === menu) {
      expect(matchMedia('(forced-colors: none)').matches).toBe(true);
      await document.fonts.ready;
      await menu('ordinary');
    }
    for (const scheme of ['light', 'dark']) {
      await commands.forcedColors(true, scheme);
      expect(
        matchMedia(`(forced-colors: active) and (prefers-color-scheme: ${scheme})`).matches,
      ).toBe(true);
      await document.fonts.ready;
      await check(scheme);
    }
  } finally {
    await commands.forcedColors(false);
  }
}, 20000);
