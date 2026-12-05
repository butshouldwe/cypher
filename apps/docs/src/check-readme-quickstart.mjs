import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { quickstartSnippets } from '../../../packages/cypher/scripts/readme-quickstart.mjs';

const repo = await realpath(fileURLToPath(new URL('../../../', import.meta.url)));
const pkg = join(repo, 'packages/cypher');
const screenshots = resolve(process.argv[2] ?? 'readme-screenshots');
const temporaryParent = await realpath(process.env.RUNNER_TEMP ?? tmpdir());
const fromRepo = relative(repo, temporaryParent);
assert(
  fromRepo === '..' || fromRepo.startsWith(`..${sep}`) || isAbsolute(fromRepo),
  'Use a temp dir outside the repo',
);

const quickstart = quickstartSnippets(
  await readFile(join(repo, 'README.md'), 'utf8'),
  await readFile(join(pkg, 'README.md'), 'utf8'),
);
console.log('Both READMEs have identical Quickstart sections with bash, ts, and tsx fences');

const app = await mkdtemp(join(temporaryParent, 'cypher-readme-'));
try {
  execFileSync('pnpm', ['pack', '--pack-destination', app], { cwd: pkg });
  const tarballs = (await readdir(app)).filter((name) => name.endsWith('.tgz'));
  assert.equal(tarballs.length, 1, 'Expected one packed Cypher tarball');
  const tarball = join(app, tarballs[0]);
  assert.deepEqual(
    execFileSync('tar', ['-xOf', tarball, 'package/README.md']),
    await readFile(join(pkg, 'README.md')),
    'The tarball must contain the npm README verbatim',
  );
  console.log(`Verified package/README.md in ${tarballs[0]}`);

  // The exact Argus version may not be public until this release is approved.
  // Install its packed sibling, not workspace source or a different version.
  const argus = join(repo, 'packages/argus');
  const { name, version } = JSON.parse(await readFile(join(argus, 'package.json'), 'utf8'));
  const packedCypher = JSON.parse(execFileSync('tar', ['-xOf', tarball, 'package/package.json']));
  if (packedCypher.dependencies?.[name] === version) {
    const argusPacks = join(app, 'argus-pack');
    await mkdir(argusPacks);
    execFileSync('pnpm', ['pack', '--pack-destination', argusPacks], { cwd: argus });
    const [argusTarball, ...others] = (await readdir(argusPacks)).filter((file) =>
      file.endsWith('.tgz'),
    );
    assert(argusTarball && !others.length, 'Expected one packed Argus tarball');
    const overrides = { [`${name}@${version}`]: `file:./argus-pack/${argusTarball}` };
    await writeFile(join(app, 'pnpm-workspace.yaml'), `overrides: ${JSON.stringify(overrides)}\n`);
    console.log(`Using packed dependency ${name}@${version}: ${argusTarball}`);
  }

  const { packageManager } = JSON.parse(await readFile(join(repo, 'package.json'), 'utf8'));
  await writeFile(
    join(app, 'package.json'),
    JSON.stringify({
      name: 'readme-quickstart',
      private: true,
      type: 'module',
      packageManager,
    }),
  );
  const env = {
    ...process.env,
    npm_config_userconfig: join(app, '.npmrc'),
    NPM_CONFIG_USERCONFIG: join(app, '.npmrc'),
  };
  await writeFile(join(app, '.npmrc'), 'registry=https://registry.npmjs.org/\n');
  const pnpm = (...args) => execFileSync('pnpm', args, { cwd: app, env, stdio: 'inherit' });
  pnpm('add', 'react@19', 'react-dom@19', 'vite', '@vitejs/plugin-react');
  let substitutions = 0;
  for (const line of quickstart.bash.trim().split('\n')) {
    const [command, verb, ...args] = line.trim().split(/\s+/);
    assert(command === 'pnpm' && verb === 'add', `Expected pnpm add: ${line}`);
    pnpm(
      verb,
      ...args.map((arg) => {
        if (arg !== '@butshouldwe/cypher') return arg;
        substitutions++;
        return tarball;
      }),
    );
  }
  assert.equal(substitutions, 1, 'Quickstart must install Cypher once');
  await writeFile(join(app, 'vite.config.ts'), quickstart.ts);
  await writeFile(join(app, 'App.tsx'), quickstart.tsx);
  await writeFile(
    join(app, 'index.html'),
    `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
  <body><div id="root"></div><script type="module" src="/main.tsx"></script></body>
</html>
`,
  );
  await writeFile(
    join(app, 'main.tsx'),
    `import { createRoot } from 'react-dom/client';
import { App } from './App';
createRoot(document.querySelector('#root')!).render(<App />);
`,
  );
  pnpm('exec', 'vite', 'build');

  const files = new Map();
  const dist = join(app, 'dist');
  files.set('/', ['text/html', await readFile(join(dist, 'index.html'))]);
  for (const asset of await readdir(join(dist, 'assets'))) {
    const type = { '.js': 'text/javascript', '.css': 'text/css' }[extname(asset)];
    files.set(`/assets/${asset}`, [
      type ?? 'application/octet-stream',
      await readFile(join(dist, 'assets', asset)),
    ]);
  }
  const server = createServer((request, response) => {
    const file = files.get(request.url);
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': file[0] }).end(file[1]);
  });
  await new Promise((listen, reject) => {
    server.once('error', reject).listen(0, '127.0.0.1', listen);
  });
  try {
    const browser = await chromium.launch();
    try {
      await mkdir(screenshots, { recursive: true });
      for (const width of [390, 1280]) {
        const page = await browser.newPage({
          viewport: { width, height: 400 },
          reducedMotion: 'reduce',
        });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`http://127.0.0.1:${server.address().port}`);
        const button = page.getByRole('button', { name: 'Ship it' });
        const sample = () =>
          button.evaluate(
            async (node) => {
              const css = getComputedStyle(node);
              const accent = css.getPropertyValue('--cy-accent').trim();
              await Promise.all(node.getAnimations().map((animation) => animation.finished));
              return {
                accent,
                background: css.backgroundColor,
                radius: css.borderRadius,
                theme: document.documentElement.dataset.theme,
              };
            },
            undefined,
            { timeout: 5_000 },
          );
        const riso = await sample();
        assert.equal(riso.theme, 'riso-proof');
        await page.screenshot({ path: join(screenshots, `riso-proof-${width}.png`) });
        await page.evaluate(() => {
          document.documentElement.dataset.theme = 'core';
        });
        const core = await sample();
        console.log(`${width}px ${JSON.stringify({ riso, core })}`);
        assert.equal(core.theme, 'core');
        assert(riso.accent && core.accent, 'Both themes must supply --cy-accent');
        assert.notEqual(riso.accent, core.accent);
        assert.notEqual(riso.background, core.background);
        await page.screenshot({ path: join(screenshots, `core-${width}.png`) });
        await page.keyboard.press('Tab');
        assert(await button.evaluate((node) => node.matches(':focus-visible')));
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
  }
} finally {
  await rm(app, { recursive: true, force: true });
}
