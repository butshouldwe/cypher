/*
 * Visual verification of the Phase 1A primitives in Storybook.
 * Serves storybook-static and captures each primitive story under every
 * theme via the ?globals=theme:<id> URL param, plus the side-by-side proof.
 * Usage: node scripts/verify-storybook.mjs <checkpoint-name>
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(appDir, '../..');
const checkpoint = process.argv[2];
if (!checkpoint) {
  console.error('usage: node scripts/verify-storybook.mjs <checkpoint-name>');
  process.exit(1);
}
const outDir = resolve(repoRoot, 'artifacts/visual-verification', checkpoint);
await mkdir(outDir, { recursive: true });

const PORT = 6007;
const BASE = `http://localhost:${PORT}`;

// A previous run's orphan on this port serves broken responses (EPIPE on
// logging) while still winning the bind — fail loud instead of limping.
const occupied = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(1500) })
  .then(() => true)
  .catch((err) => err?.name === 'TimeoutError');
if (occupied) {
  throw new Error(
    `port ${PORT} already in use — kill the orphan server first (pkill -f "http\\.server ${PORT}")`,
  );
}

// python http.server: no clean-URL redirects that would strip ?id= from iframe.html
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
  cwd: resolve(appDir, 'storybook-static'),
  stdio: 'pipe',
});
{
  const deadline = Date.now() + 30000;
  let up = false;
  while (!up && Date.now() < deadline) {
    up = await fetch(`${BASE}/iframe.html`)
      .then((res) => res.ok)
      .catch(() => false);
    if (!up) await new Promise((r) => setTimeout(r, 300));
  }
  if (!up) {
    server.kill();
    throw new Error('storybook static server never became reachable');
  }
}

let browser = await chromium.launch();
const shots = [];

/*
 * SB10 production builds resolve stories through the manager, so we load
 * the manager route and screenshot the preview iframe element — which also
 * exercises the real theme toolbar global.
 */
const failures = [];

/*
 * One page reused for every story: fresh-page-per-story exhausted the
 * static server after ~20 manager loads (both early batch runs stalled at
 * the same point); a single tab keeps manager assets cached, so only the
 * first navigation pays the full load.
 */
let page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
page.setDefaultTimeout(20000);
let firstLoad = true;

/*
 * Direct iframe route: `iframe.html?id=<story>&globals=theme:<id>` renders
 * the bare preview — globals resolve from the URL, no manager app. (The
 * Phase 1A "manager-route-only" finding was the serve clean-URL bug in
 * disguise; verified working against python http.server.) An order of
 * magnitude lighter per shot than driving the manager.
 */
async function captureInner(file, storyId, theme, { width, height }) {
  if (width && height) await page.setViewportSize({ width, height });
  const globals = theme ? `&globals=theme:${theme}` : '';
  await page.goto(`${BASE}/iframe.html?id=${storyId}${globals}`, {
    waitUntil: 'load',
    timeout: 20000,
  });
  await page.waitForTimeout(firstLoad ? 2200 : 900);
  firstLoad = false;
  await page.screenshot({ path: resolve(outDir, file), animations: 'disabled', timeout: 15000 });
}

async function capture(name, storyId, theme, opts = {}) {
  // Deterministic names → a rerun resumes instead of restarting.
  const file = `${name}.png`;
  if (existsSync(resolve(outDir, file))) {
    shots.push({ file, storyId, theme: theme ?? 'core', cached: true });
    return;
  }
  try {
    // Watchdog: nothing observable should exceed a minute; if it does,
    // burn the tab and keep the batch moving.
    await Promise.race([
      captureInner(file, storyId, theme, opts),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('story watchdog (60s)')), 60000),
      ),
    ]);
    shots.push({ file, storyId, theme: theme ?? 'core' });
    console.log('  captured', file);
  } catch (error) {
    failures.push({ storyId, theme, error: String(error).split('\n')[0] });
    console.log('  FAILED', storyId, theme ?? '');
    // Recovery must be watchdogged too — page.close() itself can hang on a
    // wedged renderer; if the browser is gone, relaunch it whole.
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    await Promise.race([page.close().catch(() => {}), sleep(5000)]);
    try {
      page = await Promise.race([
        browser.newPage({ viewport: { width: 1280, height: 860 } }),
        sleep(10000).then(() => Promise.reject(new Error('newPage hang'))),
      ]);
    } catch {
      console.log('  relaunching browser');
      await Promise.race([browser.close().catch(() => {}), sleep(5000)]);
      browser = await chromium.launch();
      page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    }
    page.setDefaultTimeout(20000);
    firstLoad = true;
  }
}

/*
 * Story list derives from the built index; optional third argv filters by
 * id prefix (e.g. "layout-") so batch verification scales. Per the build
 * manifest, components are built in Core and verified in Cypher.
 */
const prefixes = (process.argv[4] ?? '').split(',').filter(Boolean);
const index = JSON.parse(await (await fetch(`${BASE}/index.json`)).text());
const stories = Object.values(index.entries)
  .filter(
    (entry) =>
      entry.type === 'story' &&
      (prefixes.length === 0 || prefixes.some((p) => entry.id.startsWith(p))),
  )
  .map((entry) => entry.id);
console.log(
  `capturing ${stories.length} stories${prefixes.length ? ` (prefixes: ${prefixes.join(', ')})` : ''}`,
);

for (const theme of ['core', 'cypher']) {
  for (const story of stories) {
    await capture(`${story}-${theme}`, story, theme);
  }
}

if (prefixes.length === 0) {
  await capture('theme-proof-side-by-side', 'foundation-theme-proof--side-by-side', null, {
    width: 1920,
    height: 1080,
  });
}

const version = browser.version();
await browser.close();
server.kill();

await writeFile(
  resolve(outDir, 'metadata.json'),
  JSON.stringify(
    {
      checkpoint,
      capturedAt: new Date().toISOString(),
      method: 'playwright chromium headless against built storybook-static',
      browserVersion: version,
      shots,
    },
    null,
    2,
  ),
);
if (failures.length > 0) {
  console.error('FAILURES:', JSON.stringify(failures, null, 1));
  process.exitCode = 1;
}
console.log('done →', outDir);
