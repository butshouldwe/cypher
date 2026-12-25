import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { baseCacheKey, canAffectPreview, selectCaptures } from './core.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const origin = 'http://127.0.0.1:6106';
export const run = (cwd, cmd, ...args) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
const writeJson = (path, data) => writeFile(path, `${JSON.stringify(data, null, 2)}\n`);
const storybook = 'node_modules/.bin/storybook';

async function assertPortFree() {
  const listener = createServer().listen(6106, '127.0.0.1');
  try {
    await once(listener, 'listening');
  } catch (error) {
    throw new Error('Storybook port 6106 is unavailable; no existing server was used.', {
      cause: error,
    });
  }
  await new Promise((done) => listener.close(done));
}

export async function withStorybook(tree, log, visit) {
  await assertPortFree();
  const cwd = join(tree, 'apps/docs');
  const child = spawn(
    storybook,
    [
      'dev',
      '--host',
      '127.0.0.1',
      '--port',
      '6106',
      '--exact-port',
      '--ci',
      '--disable-telemetry',
      '--no-version-updates',
    ],
    {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let output = '';
  let spawnError;
  for (const pipe of [child.stdout, child.stderr])
    pipe.on('data', (chunk) => {
      output += chunk;
    });
  child.on('error', (error) => {
    spawnError = error;
  });
  const closed = once(child, 'close').catch(() => {});
  try {
    const until = Date.now() + 60_000;
    // Never make an HTTP request until this exact-port child has reported readiness.
    while (!output.includes('127.0.0.1:6106')) {
      if (spawnError) throw spawnError;
      if (child.exitCode !== null || Date.now() > until)
        throw new Error('Exact-port Storybook did not start.');
      await delay(100);
    }
    if (child.exitCode !== null || child.signalCode)
      throw new Error('Exact-port Storybook exited.');
    return await visit(cwd);
  } finally {
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      const stopped = await Promise.race([
        closed.then(() => true),
        delay(2_000, false, { ref: false }),
      ]);
      if (!stopped) child.kill('SIGKILL');
    }
    await closed;
    await writeFile(log, output);
  }
}

function buildDependencies(tree) {
  run(
    tree,
    'pnpm',
    '--filter',
    '@butshouldwe/argus',
    '--filter',
    '@butshouldwe/argus-base',
    'build',
  );
}

export async function inventory(page) {
  // Storybook's index omits inherited parameters; ask its prepared story store.
  // Vite may reload once when first discovering dependencies in a fresh tree.
  for (let attempt = 0; ; attempt += 1) {
    try {
      await page.goto(`${origin}/iframe.html`);
      await page.waitForFunction(() => Boolean(window.__STORYBOOK_PREVIEW__?.storyStoreValue));
      return await page.evaluate(async () => {
        const response = await fetch('/index.json');
        if (!response.ok) throw new Error(`Story index HTTP ${response.status}`);
        const entries = Object.values((await response.json()).entries).filter(
          ({ type }) => type === 'story',
        );
        const store = window.__STORYBOOK_PREVIEW__.storyStoreValue;
        const themes = store.projectAnnotations.globalTypes.theme.toolbar.items;
        const captures = {};
        for (let offset = 0; offset < entries.length; offset += 32) {
          await Promise.all(
            entries.slice(offset, offset + 32).map(async ({ id }) => {
              const { parameters, storyGlobals } = await store.loadStory({ storyId: id });
              if (
                parameters.chromatic?.disable !== true &&
                parameters.chromatic?.disableSnapshot !== true
              ) {
                captures[id] = {
                  delay: parameters.chromatic?.delay ?? 0,
                  theme: storyGlobals?.theme,
                };
              }
            }),
          );
        }
        if (!Object.keys(captures).length || !themes.length)
          throw new Error('Empty Storybook capture inventory');
        return {
          themes: themes.map((item) => (typeof item === 'string' ? item : item.value)),
          captures,
        };
      });
    } catch (error) {
      if (attempt === 2 || !/context was destroyed|dynamically imported module/.test(error.message))
        throw error;
      await delay(500);
    }
  }
}

function affectedStories(cwd, base, paths) {
  // Shared inputs and removals cannot be safely pruned from just the head graph.
  const removed = run(
    root,
    'git',
    'diff',
    '--name-only',
    '--no-renames',
    '--diff-filter=D',
    '-z',
    base,
    'HEAD',
  );
  if (
    paths.some((file) => !/^packages\/cypher\/src\/.*\.[cm]?tsx?$/.test(file)) ||
    removed.split('\0').some(canAffectPreview)
  )
    return null;
  const result = JSON.parse(
    run(
      cwd,
      storybook,
      'tools',
      '--attach',
      '-p',
      '6106',
      '--json',
      'stories',
      'changed',
      '--since',
      base,
    ),
  );
  if (
    ['unreachableFiles', 'unindexedStoryFiles', 'changedConfigFiles', 'pendingFiles'].some(
      (key) => result[key].length,
    ) ||
    result.unreachableFilesTruncated
  )
    return null;
  if (!result.stories.every(({ storyId }) => typeof storyId === 'string' && storyId.length)) {
    throw new Error('Storybook returned malformed affected-story metadata.');
  }
  return result.stories.length ? result.stories.map(({ storyId }) => storyId) : null;
}

export function watchStoryCompletion() {
  // Listen when Storybook creates its channel, before a fast story can finish.
  const statuses = new Map();
  window.cypherVisualStoryStatuses = statuses;
  let channel;
  Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get: () => channel,
    set(next) {
      if (next === channel) return;
      channel?.off('storyFinished', record);
      channel = next;
      channel?.on('storyFinished', record);
    },
  });
  function record({ storyId, status }) {
    statuses.set(storyId, status);
  }
  // Vite's dev preview leaves bracket-form NODE_ENV reads untouched.
  window.process ??= { env: { NODE_ENV: 'development' } };

  // Repainting the fractional QR logo over an already painted canvas can
  // change its edge alpha even with identical geometry. Defer its first
  // paint, not layout. Remove this rule before measuring the real story.
  if (!new URL(location.href).searchParams.has('id')) return;
  const style = document.createElement('style');
  style.textContent =
    'canvas[role="img"] + span[aria-hidden="true"] { visibility: hidden !important }';
  const observer = new MutationObserver(() => {
    if (!document.head) return;
    observer.disconnect();
    document.head.append(style);
  });
  observer.observe(document, { childList: true, subtree: true });
  window.showCanvasOverlay = () => style.remove();
}

export function renderReady({ id, expected, statuses = window.cypherVisualStoryStatuses, actual }) {
  const doc = globalThis.document;
  if (doc?.body?.classList.contains('sb-show-errordisplay'))
    throw new Error(doc.querySelector('#error-message')?.textContent || 'Story render failed');
  const status = statuses?.get(id);
  if (status === 'error') throw new Error('Story render or play failed');
  return status === 'success' && (actual ?? doc?.documentElement.dataset.theme) === expected;
}

class CaptureError extends Error {
  constructor(cause, side, id, theme, stage) {
    const kind = cause.name === 'TimeoutError' ? 'timeout' : 'capture';
    super(`${side} ${id} / ${theme} (${stage}): ${cause.message}`, { cause });
    this.details = { kind, stage, side, id, theme, message: cause.message };
  }
}

export function reportError(error) {
  if (error instanceof CaptureError) return error.details;
  const { status: code, signal, stdout, stderr } = error;
  return {
    kind: 'run',
    message: error.message,
    command: 'status' in error ? { code, signal, stdout, stderr } : undefined,
  };
}

// Full-page Playwright screenshots can briefly shrink Chromium to 1×1.
// Paint outside the frame without resizing it. Chromium uses the last
// --blink-settings switch, so preserve Playwright's headless mouse settings here.
export const captureArgs = [
  '--disable-partial-raster',
  '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4,mainFrameClipsContent=false',
];

async function fullPage(page, [width, height]) {
  const client = await page.context().newCDPSession(page);
  try {
    const { data } = await client.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    return Buffer.from(data, 'base64');
  } finally {
    await client.detach();
  }
}

// Chromium can silently ignore a launch setting. Two equally blank images
// would pass comparison, so exercise the actual capture path before either side.
export async function verifyFullPage(context) {
  const page = await context.newPage();
  try {
    const mouse = '(hover: hover) and (pointer: fine)';
    if (!(await page.evaluate((query) => matchMedia(query).matches, mouse)))
      throw new Error(`Full-page capture: expected mouse input matching ${mouse}.`);
    const { width, height } = page.viewportSize();
    await page.setContent(
      `<!doctype html><body style="margin:0"><div style="height:200vh"></div><div style="height:16px;background:#17ac39"></div>`,
    );
    const bottom = height * 2 + 16;
    const image = PNG.sync.read(await fullPage(page, [width, bottom]));
    if (
      image.width !== width ||
      image.height !== bottom ||
      image.data.readUInt32BE(((bottom - 8) * width + 8) * 4) !== 0x17ac39ff
    )
      throw new Error('Full-page capture: missing mark below the viewport.');
  } finally {
    await page.close();
  }
}

function preparePicture() {
  // Do this before settling: Playwright normally changes inline styles
  // during the screenshot itself. A fresh navigation resets each attempt.
  for (const element of document.querySelectorAll('input, textarea, [contenteditable]'))
    element.style.setProperty('caret-color', 'transparent', 'important');
  for (const animation of document.getAnimations()) {
    if (animation.playState === 'idle' || animation.playState === 'finished') continue;
    if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.finish();
    else animation.cancel();
  }
  window.showCanvasOverlay?.();
}

// This runs in the preview. Quiet frames alone cannot detect a pending
// debounced resize: visx may leave the previous plot in place for 300 ms.
function settled() {
  // Playwright polls once per animation frame, in a fresh document per capture.
  if (!window.cypherVisualSettle) {
    const observer = new MutationObserver(() => {
      window.cypherVisualSettle.frames = 0;
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    window.cypherVisualSettle = { observer, frames: 0 };
  }
  const state = window.cypherVisualSettle;
  if (document.fonts.status !== 'loaded') {
    state.frames = 0;
    return false;
  }
  state.frames += 1;
  if (state.frames < 3) return false;

  const breakpoint = matchMedia('(width >= 40rem)');
  const boxes = [...document.querySelectorAll('div[style]')].filter((box) => {
    const { position, inset, overflow } = box.style;
    const wrapper = box.parentElement.style;
    return (
      position === 'absolute' &&
      inset === '0px' &&
      overflow === 'hidden' &&
      wrapper.position === 'relative' &&
      wrapper.width === '100%' &&
      wrapper.height === '100%'
    );
  });
  const logos = [...document.querySelectorAll('canvas[role="img"] + span[aria-hidden="true"]')];
  const measure = () => ({
    viewport: { width: innerWidth, height: innerHeight },
    wide: breakpoint.matches,
    page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    fonts: document.fonts.status,
    plots: boxes.map((box) => {
      const { width, height } = box.getBoundingClientRect();
      const svg = box.querySelector('svg[role="img"]');
      const card = box.closest('figure');
      return {
        padding: card ? getComputedStyle(card).padding : null,
        width,
        height,
        drawnWidth: svg?.width.baseVal.value,
        drawnHeight: svg?.height.baseVal.value,
      };
    }),
    logos: logos.map((logo) => logo.getBoundingClientRect().toJSON()),
  });
  const start = measure();
  if (
    start.plots.some(
      ({ width, height, drawnWidth, drawnHeight }) =>
        width && height && (drawnWidth !== width || drawnHeight !== height),
    )
  )
    return false;

  // Arm in the very same frame as the successful settle, not on a later
  // round trip. Endpoints alone miss a layout that changes and changes back.
  state.observer.disconnect();
  const events = [];
  const note = (type, details) => events.push({ type, ms: performance.now(), details });
  const changes = new MutationObserver((records) => {
    for (const { type, target, attributeName } of records)
      note(type, { node: target.nodeName, attribute: attributeName });
  });
  changes.observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
  });
  const controller = new AbortController();
  const on = (target, type, name) =>
    target.addEventListener(type, () => note(name, measure()), {
      signal: controller.signal,
    });
  on(window, 'resize', 'resize');
  on(visualViewport, 'resize', 'visual resize');
  on(breakpoint, 'change', 'breakpoint');
  let previous = JSON.stringify(start);
  function sample() {
    const current = measure();
    const key = JSON.stringify(current);
    if (key !== previous) note('geometry', current);
    previous = key;
    return current;
  }
  let frame;
  function tick() {
    sample();
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  window.finishVisualCapture = () => {
    cancelAnimationFrame(frame);
    controller.abort();
    changes.disconnect();
    return { start, end: sample(), events };
  };
  return start.page;
}

export async function capture(page, side, id, theme, options, path, retakes = []) {
  // Pixel comparison must render the historical base even if its axe audit
  // would fail. This only changes the addon mode for these capture pages.
  const query = new URLSearchParams({
    id,
    viewMode: 'story',
    globals: `theme:${theme};a11y.manual:!true`,
  });
  for (let attempt = 1; ; attempt += 1) {
    let stage = 'navigation';
    try {
      await page.goto(`${origin}/iframe.html?${query}`);
      stage = 'render';
      await page.waitForFunction(renderReady, { id, expected: options.theme ?? theme });
      stage = 'assets';
      await page.waitForFunction(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
        return true;
      });
      if (options.delay) await delay(options.delay);
      stage = 'settle';
      await page.evaluate(preparePicture);
      const size = await page.waitForFunction(settled, undefined, { timeout: 5_000 });
      stage = 'screenshot';
      const png = await fullPage(page, await size.jsonValue());
      const record = await page.evaluate(() => window.finishVisualCapture());
      if (record.events.length) {
        if (attempt === 3) {
          const moved = [...new Set(record.events.map(({ type }) => type))].join(', ');
          const error = new CaptureError(
            new Error(`page moved on all three attempts: ${moved}`),
            side,
            id,
            theme,
            stage,
          );
          error.details.record = record;
          throw error;
        }
        retakes.push({ side, id, theme, stage, attempt: attempt + 1, record });
        continue;
      }
      if (path) {
        await writeJson(`${path}.json`, record);
        await writeFile(path, png);
      }
      return record;
    } catch (error) {
      if (error instanceof CaptureError) throw error;
      throw new CaptureError(error, side, id, theme, stage);
    }
  }
}

async function fontHash() {
  const hash = createHash('sha256');
  const fonts = [...new Set(run(root, 'fc-list', '--format=%{file}\n').trim().split('\n'))].sort();
  for (const font of fonts)
    hash.update(
      createHash('sha256')
        .update(await readFile(font))
        .digest(),
    );
  return hash.digest('hex');
}

function imagePath(folder, id, theme) {
  return join(folder, `${encodeURIComponent(id)}.${encodeURIComponent(theme)}.png`);
}

export async function diffImages(base, head, path) {
  const a = PNG.sync.read(await readFile(base));
  const b = PNG.sync.read(await readFile(head));
  const diff = new PNG({ width: Math.max(a.width, b.width), height: Math.max(a.height, b.height) });
  let pixels = 0;
  for (let y = 0; y < diff.height; y += 1) {
    for (let x = 0; x < diff.width; x += 1) {
      const inA = x < a.width && y < a.height;
      const inB = x < b.width && y < b.height;
      if (!inA && !inB) continue;
      const equal =
        inA &&
        inB &&
        a.data.readUInt32BE((y * a.width + x) * 4) === b.data.readUInt32BE((y * b.width + x) * 4);
      const i = (y * diff.width + x) * 4;
      if (!equal) {
        pixels += 1;
        diff.data.writeUInt32BE(0xff007fff, i);
      } else diff.data.writeUInt32BE(0xe6e6e6ff, i);
    }
  }
  if (pixels) await writeFile(path, PNG.sync.write(diff));
  return pixels;
}

export async function compareRevisions({ context }) {
  const base = process.env.CYPHER_VISUAL_BASE;
  const head = process.env.CYPHER_VISUAL_HEAD;
  const tools = process.env.CYPHER_VISUAL_TOOLS;
  const all = process.env.CYPHER_VISUAL_ALL === '1';
  const changed = JSON.parse(process.env.CYPHER_VISUAL_PATHS || '[]');
  if (!base || !head || !tools || (!all && !changed.length))
    throw new Error('Use pnpm visual:check --base <sha> [--all].');
  await assertPortFree();
  const cache = dirname(tools);
  const output = await mkdtemp(join(cache, 'run-'));
  const report = join(output, 'report.json');
  console.log(`Visual check report: ${report}`);
  const browser = context.browser();
  const chromium = browser.version();
  const fonts = await fontHash();
  const key = baseCacheKey(base, chromium, fonts);
  const baseline = join(cache, key);
  await mkdir(baseline, { recursive: true });
  const capturesPath = join(baseline, 'inventory.json');
  const session = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  await session.addInitScript(watchStoryCompletion);
  // A preview's HMR client must not reconnect when the next revision takes the port.
  const withPreview = (tree, log, visit) =>
    withStorybook(tree, join(output, log), async (cwd) => {
      const page = await session.newPage();
      page.setDefaultTimeout(25_000);
      try {
        return await visit(page, cwd);
      } finally {
        await page.close();
      }
    });
  const headTree = join(tools, 'head');
  let headInventory;
  let baseInventory;
  let affected;
  let selected;
  let themes;
  let misses = 0;
  const rows = [];
  const retakes = [];
  const reportData = () => ({
    base,
    head,
    chromium,
    fonts,
    key,
    changed,
    eligible: headInventory ? Object.keys(headInventory.captures).length : null,
    selected: selected ?? null,
    themes: themes ?? null,
    misses,
    threshold: 0,
    retakes,
    rows,
  });
  const captureHead = async (page) => {
    for (const id of selected) {
      if (!headInventory.captures[id]) continue;
      for (const theme of headInventory.themes)
        await capture(
          page,
          'head',
          id,
          theme,
          headInventory.captures[id],
          imagePath(output, id, theme),
          retakes,
        );
    }
  };
  try {
    await verifyFullPage(session);
    // The dependency graph needs Git history; builds must not see the source checkout.
    run(
      tools,
      'git',
      'clone',
      '--quiet',
      '--shared',
      '--no-checkout',
      '--no-tags',
      '--',
      root,
      headTree,
    );
    run(headTree, 'git', 'checkout', '--quiet', '--detach', head);
    run(headTree, 'pnpm', 'install', '--frozen-lockfile');
    buildDependencies(headTree);
    await withPreview(headTree, 'storybook-head.log', async (page, cwd) => {
      affected = all ? null : affectedStories(cwd, base, changed);
      headInventory = await inventory(page);
      baseInventory = existsSync(capturesPath)
        ? JSON.parse(await readFile(capturesPath, 'utf8'))
        : null;
      if (!baseInventory) return;
      selected = selectCaptures(baseInventory.captures, headInventory.captures, affected);
      themes = [...new Set([...headInventory.themes, ...baseInventory.themes])];
      await captureHead(page);
    });
    const headNeedsCapture = !baseInventory;
    const needsBase = () =>
      !baseInventory ||
      selected.some(
        (id) =>
          baseInventory.captures[id] &&
          baseInventory.themes.some((theme) => !existsSync(imagePath(baseline, id, theme))),
      );
    if (needsBase()) {
      const baseTree = await mkdtemp(join(tools, 'base-'));
      const archive = join(tools, 'base.tar');
      try {
        run(root, 'git', 'archive', '--output', archive, base);
        run(baseTree, 'tar', '-xf', archive);
      } finally {
        await rm(archive, { force: true });
      }
      run(baseTree, 'pnpm', 'install', '--frozen-lockfile');
      buildDependencies(baseTree);
      await withPreview(baseTree, 'storybook-base.log', async (page) => {
        baseInventory ??= await inventory(page);
        selected = selectCaptures(baseInventory.captures, headInventory.captures, affected);
        themes = [...new Set([...headInventory.themes, ...baseInventory.themes])];
        for (const id of selected) {
          if (!baseInventory.captures[id]) continue;
          for (const theme of baseInventory.themes) {
            const path = imagePath(baseline, id, theme);
            if (existsSync(path)) continue;
            const pending = `${path}.${process.pid}.tmp`;
            try {
              await capture(page, 'base', id, theme, baseInventory.captures[id], pending, retakes);
              await rename(`${pending}.json`, `${path}.json`);
              await rename(pending, path);
            } finally {
              await rm(pending, { force: true });
              await rm(`${pending}.json`, { force: true });
            }
            misses += 1;
          }
        }
        const pending = `${capturesPath}.${process.pid}.tmp`;
        await writeJson(pending, baseInventory);
        await rename(pending, capturesPath);
      });
    }
    // With no cached base inventory, the full scope is only known after both previews.
    if (headNeedsCapture) await withPreview(headTree, 'storybook-head-capture.log', captureHead);
    for (const id of selected) {
      for (const theme of themes) {
        const basePath =
          baseInventory.captures[id] && baseInventory.themes.includes(theme)
            ? imagePath(baseline, id, theme)
            : null;
        const headPath =
          headInventory.captures[id] && headInventory.themes.includes(theme)
            ? imagePath(output, id, theme)
            : null;
        if (!basePath && !headPath) continue;
        const diff = imagePath(output, `${id}.diff`, theme);
        const pixels = basePath && headPath ? await diffImages(basePath, headPath, diff) : null;
        rows.push({
          id,
          theme,
          pixels,
          base: basePath,
          head: headPath,
          diff: pixels ? diff : null,
          records:
            pixels === 0
              ? undefined
              : {
                  base: basePath && JSON.parse(await readFile(`${basePath}.json`, 'utf8')),
                  head: headPath && JSON.parse(await readFile(`${headPath}.json`, 'utf8')),
                },
        });
      }
    }
    const failures = rows
      .filter(({ pixels }) => pixels !== 0)
      .map(
        ({ id, theme, pixels, base }) =>
          `${id} / ${theme}: ${pixels === null ? (base ? 'removed' : 'added') : `${pixels} diff pixels`}`,
      );
    const eligible = Object.keys(headInventory.captures).length;
    await writeJson(report, { ...reportData(), status: failures.length ? 'diff' : 'pass' });
    console.log(
      `Visual scope: ${eligible} eligible stories; ${selected.length} affected; ${rows.length} compared; ${misses} base renders.`,
    );
    for (const failure of failures) console.error(failure);
    return { failures, report };
  } catch (error) {
    await writeJson(report, {
      ...reportData(),
      status: 'error',
      error: reportError(error),
    });
    console.error(`Visual check error: ${error.message}`);
    throw error;
  } finally {
    await session.close();
  }
}
