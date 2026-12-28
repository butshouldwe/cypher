import assert from 'node:assert/strict';
import { mkdtempDisposable, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium } from 'playwright';
import * as core from './core.mjs';
import * as runner from './run.mjs';

const { baseCacheKey, canAffectPreview, selectCaptures } = core;

// Readability checks use a running contributor preview, not the comparison port.
if (process.argv.includes('--readability')) await import('./readability.check.mjs');

if (process.argv.includes('--examples')) await import('./examples.check.mjs');

// The resize control needs a built workspace, Chromium and the preview port.
if (process.argv.includes('--resize')) {
  test('the same Charts story matches after a late resize', async () => {
    const { checkResize } = await import('./resize-probe.mjs');
    await checkResize();
  });
  test('the same Charts story matches after movement during capture', async () => {
    const { checkLateMove } = await import('./late-move.mjs');
    await checkLateMove();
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

async function moveDuringScreenshot(t, always) {
  const page = await resizePage(t, 'document.body.replaceChildren()');
  const wait = page.waitForFunction.bind(page);
  let shots = 0;
  page.waitForFunction = async (fn, ...args) => {
    const result = await wait(fn, ...args);
    if (fn.name !== 'settled') return result;
    shots += 1;
    if (always || shots === 1) {
      // Change and restore between samples. Geometry alone cannot see this.
      await page.evaluate(() => {
        document.body.textContent = 'moving';
        document.body.replaceChildren();
      });
    }
    return result;
  };
  return { page, count: () => shots };
}

test('a transient change after settle discards only that shot', async (t) => {
  const { page, count } = await moveDuringScreenshot(t, false);
  const retakes = [];
  const record = await runner.capture(
    page,
    'head',
    'family--snapshot',
    'core',
    {},
    undefined,
    retakes,
  );
  assert.equal(count(), 2);
  assert.equal(retakes.length, 1);
  assert.equal(retakes[0].side, 'head');
  assert.equal(retakes[0].record.events[0].type, 'childList');
  assert.deepEqual(record.events, []);
  assert.deepEqual(record.start, record.end);
});

test('movement after every settle fails without publishing a base picture', async (t) => {
  const { page, count } = await moveDuringScreenshot(t, true);
  const retakes = [];
  await using dir = await mkdtempDisposable(join(tmpdir(), 'moving-'));
  const path = join(dir.path, 'base.png');
  await assert.rejects(
    runner.capture(page, 'base', 'family--snapshot', 'core', {}, path, retakes),
    (error) => {
      assert.match(error.message, /base family--snapshot \/ core \(screenshot\).*childList/);
      assert.equal(error.details.record.events[0].details.node, 'BODY');
      return true;
    },
  );
  assert.equal(count(), 3);
  assert.deepEqual(
    retakes.map(({ attempt }) => attempt),
    [2, 3],
  );
  assert.deepEqual(await readdir(dir.path), []);
});

test('a clipped full page fails the below-viewport check', async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  await assert.rejects(
    runner.verifyFullPage(await browser.newContext()),
    /missing.*below the viewport/,
  );
});

test('full-page capture refuses a browser without mouse input', async (t) => {
  const browser = await chromium.launch({ args: ['--blink-settings=mainFrameClipsContent=false'] });
  t.after(() => browser.close());
  await assert.rejects(runner.verifyFullPage(await browser.newContext()), /mouse.*hover.*fine/);
});

test('full-page capture preserves the viewport and paints the bottom', async (t) => {
  const browser = await chromium.launch({ args: runner.captureArgs });
  t.after(() => browser.close());
  await runner.verifyFullPage(await browser.newContext());
});

test('a failed discovery command retains both streams and termination details', () => {
  for (const [end, code, signal] of [
    ['process.exitCode = 7', 7, null],
    ["process.kill(process.pid, 'SIGTERM')", null, 'SIGTERM'],
  ]) {
    assert.throws(
      () =>
        runner.run(
          import.meta.dirname,
          process.execPath,
          '-e',
          `console.log(JSON.stringify({ error: 'discovery' })); console.error('notice'); ${end}`,
        ),
      (error) => {
        assert.deepEqual(runner.reportError(error).command, {
          code,
          signal,
          stdout: '{"error":"discovery"}\n',
          stderr: 'notice\n',
        });
        return true;
      },
    );
  }
});

test('a decorative canvas overlay first paints after assets and is visible for capture', async (t) => {
  const page = await resizePage(
    t,
    `
    document.body.innerHTML = '<canvas role="img"></canvas><span aria-hidden="true">?</span><input>';
    const logo = document.querySelector('span');
    window.initialVisibility = getComputedStyle(logo).visibility;
  `,
  );
  await page.addInitScript(runner.watchStoryCompletion);
  const record = await runner.capture(page, 'head', 'family--snapshot', 'core', {});
  assert.equal(await page.evaluate(() => window.initialVisibility), 'hidden');
  assert.equal(await page.locator('span').isVisible(), true);
  assert.equal(
    await page.locator('input').evaluate((input) => getComputedStyle(input).caretColor),
    'rgba(0, 0, 0, 0)',
  );
  assert.equal(record.start.logos.length, 1);
  assert.deepEqual(record.start, record.end);
  assert.deepEqual(record.events, []);
});
