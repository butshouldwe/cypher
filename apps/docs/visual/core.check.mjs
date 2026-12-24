import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';
import * as core from './core.mjs';
import * as runner from './run.mjs';

const { baseCacheKey, canAffectPreview, selectCaptures } = core;

// The resize control needs a built workspace, Chromium and the preview port.
if (process.argv.includes('--resize')) {
  test('the same Charts story matches after a late resize', async () => {
    const { checkResize } = await import('./resize-probe.mjs');
    await checkResize();
  });
}

test('a harness-only diff does not open the preview', () => {
  const paths = [
    'apps/docs/visual/cli.mjs',
    'apps/docs/visual/package.json',
    'apps/docs/visual/pnpm-lock.yaml',
    'docs/VISUAL-CHECK.md',
    'receipts/evidence/local-visual-check/cold.txt',
    'package.json',
  ];
  const base = { scripts: { build: 'turbo build' }, devDependencies: { turbo: '1.0.0' } };
  const head = { ...base, scripts: { ...base.scripts, 'visual:check': 'node cli.mjs' } };
  assert.deepEqual(core.previewPaths(paths, base, head), []);
  assert.deepEqual(core.previewPaths([...paths, 'pnpm-lock.yaml'], base, head), ['pnpm-lock.yaml']);
  assert.deepEqual(core.previewPaths(paths, base, { ...head, scripts: {} }), ['package.json']);
  assert.deepEqual(core.previewPaths(paths, base, { ...head, devDependencies: {} }), [
    'package.json',
  ]);
});

test('the screenshot readiness signal survives completion between polling ticks', () => {
  const statuses = new Map([['family--snapshot', 'success']]);
  const capture = { statuses, id: 'family--snapshot', expected: 'core', actual: 'core' };
  assert.equal(runner.renderReady(capture), true);
  assert.equal(runner.renderReady({ ...capture, actual: 'cypher' }), false);
  assert.equal(runner.renderReady({ ...capture, id: 'other--story' }), false);
  statuses.set('family--snapshot', 'error');
  assert.throws(() => runner.renderReady(capture), /failed/);
});

test('a render wait timeout retains the capture identity and stage', async () => {
  const timeout = Object.assign(new Error('Timeout 25000ms exceeded'), { name: 'TimeoutError' });
  const page = {
    goto: async () => {},
    waitForFunction: async () => {
      throw timeout;
    },
  };
  await assert.rejects(
    async () => runner.capture(page, 'base', 'family--snapshot', 'core', {}, 'unused.png'),
    {
      details: {
        kind: 'timeout',
        stage: 'render',
        side: 'base',
        id: 'family--snapshot',
        theme: 'core',
        message: timeout.message,
      },
    },
  );
});

async function resizePage(t, update) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route('**/iframe.html?*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<html data-theme="core"><body style="margin:0">
        <div style="width:100%;height:100%;position:relative">
          <div style="position:absolute;inset:0;overflow:hidden">
            <svg role="img" width="100" height="100"></svg>
          </div>
        </div>
        <script>
          window.cypherVisualStoryStatuses = new Map([['family--snapshot', 'success']]);
          ${update}
        </script>`,
    }),
  );
  return page;
}

test('capture waits through a quiet interval before a late responsive draw', async (t) => {
  const page = await resizePage(
    t,
    `
    setTimeout(() => {
      const svg = document.querySelector('svg');
      const box = svg.parentElement.getBoundingClientRect();
      svg.setAttribute('width', box.width);
      svg.setAttribute('height', box.height);
    }, 450);
  `,
  );
  await runner.capture(page, 'head', 'family--snapshot', 'core', {});
  assert.equal(await page.locator('svg').getAttribute('width'), String(page.viewportSize().width));
});

test('a page that never settles reports the capture identity and stage', async (t) => {
  const page = await resizePage(
    t,
    `
    document.body.replaceChildren();
    function change() {
      document.body.textContent = String(performance.now());
      requestAnimationFrame(change);
    }
    change();
  `,
  );
  await assert.rejects(runner.capture(page, 'base', 'family--snapshot', 'core', {}), (error) => {
    const { message, ...details } = error.details;
    assert.match(message, /Timeout 5000ms/);
    assert.deepEqual(details, {
      kind: 'timeout',
      stage: 'settle',
      side: 'base',
      id: 'family--snapshot',
      theme: 'core',
    });
    return true;
  });
});

test('test, declaration and docs changes do not start Storybook', () => {
  for (const file of [
    'packages/cypher/src/button.test.tsx',
    'packages/cypher/src/button.d.ts',
    'packages/cypher/src/button.types.ts',
    'apps/docs/src/Welcome.mdx',
    'docs/VISUAL-CHECK.md',
    'apps/docs/visual/core.mjs',
  ])
    assert.equal(canAffectPreview(file), false, file);
  for (const file of [
    'packages/cypher/src/button.tsx',
    'packages/argus/src/index.ts',
    'apps/docs/.storybook/preview.ts',
    'apps/docs/public/logo.svg',
    'pnpm-lock.yaml',
  ])
    assert.equal(canAffectPreview(file), true, file);
});

test('cache identity changes with the base, Chromium build or installed fonts', () => {
  const input = ['base', 'chromium', 'fonts'];
  assert.equal(baseCacheKey(...input), baseCacheKey(...input));
  for (const index of input.keys()) {
    const altered = input.with(index, 'different');
    assert.notEqual(baseCacheKey(...input), baseCacheKey(...altered));
  }
});

test('matches capture eligibility on both sides and detects removed captures', () => {
  const base = { shared: {}, retired: {}, untouched: {} };
  const head = { shared: {}, added: {}, untouched: {} };
  assert.deepEqual(selectCaptures(base, head, ['shared', 'retired', 'added', 'uncaptured']), [
    'added',
    'retired',
    'shared',
  ]);
  assert.deepEqual(selectCaptures(base, head, null), ['added', 'retired', 'shared', 'untouched']);
});

test('inventory changes survive a dependency result containing only the retained capture', () => {
  const snapshot = 'visual-regression-choice-controls--snapshot';
  const removed = `${snapshot}-selection`;
  const added = `${snapshot}-new`;
  const unselected = 'another-family--snapshot';
  const base = { [snapshot]: {}, [removed]: {}, [unselected]: {} };
  const head = { [snapshot]: {}, [added]: {}, [unselected]: {} };
  assert.deepEqual(selectCaptures(base, head, [snapshot]), [snapshot, added, removed]);
});
