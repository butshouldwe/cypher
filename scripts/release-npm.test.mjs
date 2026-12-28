// Tests for scripts/release-npm.mjs and the policy of .github/workflows/publish.yml.
// Run: node --test scripts/release-npm.test.mjs
//
// The staging tests put a stub `npm` first on PATH. The stub records every
// call and answers `view` from a state file, so no test reaches a registry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const script = join(here, 'release-npm.mjs');
const workflowPath = join(root, '.github/workflows/publish.yml');
const REPO = 'butshouldwe/cypher';
const RELEASE_PACKAGES = ['packages/cypher'];
const fixtureHome = scratch();

function run(args, { env = {}, cwd = root } = {}) {
  // setup-node exports a placeholder token and npmrc. Only explicit fixtures
  // may supply credentials/configuration to the subprocess under test.
  const inheritedEnv = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(NODE_AUTH_TOKEN|NPM_TOKEN|NPM_AUTH_TOKEN)$|authToken|^npm_config_/i.test(key),
    ),
  );
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [script, ...args],
      {
        cwd,
        env: {
          ...inheritedEnv,
          HOME: fixtureHome,
          NPM_CONFIG_USERCONFIG: join(fixtureHome, '.npmrc'),
          NPM_CONFIG_GLOBALCONFIG: join(fixtureHome, 'global.npmrc'),
          GITHUB_STEP_SUMMARY: '',
          GITHUB_ACTIONS: 'true',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_WORKFLOW_REF: `${REPO}/.github/workflows/publish.yml@refs/heads/main`,
          ...env,
        },
      },
      (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }),
    );
  });
}

function scratch() {
  return mkdtempSync(join(tmpdir(), 'release-npm-'));
}

function makePackage(base, name, overrides = {}) {
  const dir = join(base, name.replace(/[@/]/g, '_'));
  mkdirSync(dir, { recursive: true });
  const manifest = {
    name,
    version: '1.2.3',
    license: 'MIT',
    repository: { type: 'git', url: `git+https://github.com/${REPO}.git` },
    publishConfig: { access: 'public' },
    ...overrides,
  };
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest, null, 2));
  writeFileSync(join(dir, 'index.js'), 'export default 1;\n');
  return dir;
}

async function packCypher() {
  const base = scratch();
  const pkg = makePackage(base, '@butshouldwe/cypher');
  const out = join(base, 'release');
  const r = await run(['pack', out, '--repository', REPO, pkg]);
  assert.equal(r.code, 0, r.stderr);
  const manifest = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
  return { base, out, manifest };
}

// A stub npm. State maps "<name>@<version>" to a view answer:
// { present: {integrity, tarball} } | "E404" | "EBROKEN".
// Staging does not change what an anonymous registry read returns.
function stubNpm(base, { version = '11.15.0', state = {}, failStage = false, staged = {} } = {}) {
  const bin = join(base, 'bin');
  mkdirSync(bin, { recursive: true });
  const statePath = join(base, 'npm-state.json');
  const logPath = join(base, 'npm-calls.jsonl');
  writeFileSync(statePath, JSON.stringify(state));
  writeFileSync(logPath, '');
  const stub = `#!${process.execPath}
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(logPath)}, JSON.stringify({ args, cwd: process.cwd() }) + '\\n');
const db = JSON.parse(fs.readFileSync(${JSON.stringify(statePath)}, 'utf8'));
if (args[0] === '--version') { console.log(${JSON.stringify(version)}); process.exit(0); }
if (args[0] === 'view') {
  const answer = db[args[1]];
  if (answer === undefined || answer === 'E404') {
    console.error('npm error code E404');
    console.log(JSON.stringify({ error: { code: 'E404', summary: 'Not Found' } }));
    process.exit(1);
  }
  if (answer === 'EBROKEN') { console.error('npm error code ECONNRESET'); process.exit(1); }
  console.log(JSON.stringify([answer.present]));
  process.exit(0);
}
if (args[0] === 'stage' && args[1] === 'publish') {
  if (${JSON.stringify(failStage)}) { console.error('npm error code E403'); process.exit(1); }
  const file = require('node:path').basename(args[2]);
  const name = '@butshouldwe/' + file.replace(/^butshouldwe-|-1\\.2\\.3\\.tgz$/g, '');
  const staged = ${JSON.stringify(staged)};
  console.log(JSON.stringify({ [name]: staged[name] ?? { stageId: 'stage-fixture-id' } }));
  process.exit(0);
}
console.error('stub npm: unexpected call ' + args.join(' '));
process.exit(9);
`;
  const npm = join(bin, 'npm');
  writeFileSync(npm, stub);
  chmodSync(npm, 0o755);
  const calls = () =>
    readFileSync(logPath, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l).args);
  return { env: { PATH: `${bin}:${process.env.PATH}` }, calls };
}

// Serves files from `dir` the way the registry serves tarballs.
async function tarballServer(dir, corruptFile) {
  const server = createServer((req, res) => {
    try {
      const body = readFileSync(join(dir, basename(req.url)));
      res.writeHead(200);
      res.end(basename(req.url) === corruptFile ? Buffer.from('corrupt download') : body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, [127, 0, 0, 1].join('.'), r));
  const registry = `http://${[127, 0, 0, 1].join('.')}:${server.address().port}/`;
  return { registry, close: () => new Promise((r) => server.close(r)) };
}

const stageCalls = (calls) => calls().filter((a) => a[0] === 'stage' && a[1] === 'publish');

// ---------------------------------------------------------------- pack

test('pack records the Cypher tarball in the manifest and SHA256SUMS', async () => {
  const { out, manifest } = await packCypher();
  assert.deepEqual(
    manifest.map((e) => e.name),
    ['@butshouldwe/cypher'],
  );
  for (const e of manifest) {
    const bytes = readFileSync(join(out, e.file));
    assert.equal(e.sha256, createHash('sha256').update(bytes).digest('hex'));
    assert.equal(e.integrity, 'sha512-' + createHash('sha512').update(bytes).digest('base64'));
  }
  const sums = readFileSync(join(out, 'SHA256SUMS'), 'utf8');
  assert.match(sums, new RegExp(`^${manifest[0].sha256}  ${manifest[0].file}$`, 'm'));
});

for (const [label, overrides, reason] of [
  ['a private package', { private: true }, /private/],
  ['a workspace: dependency', { dependencies: { x: 'workspace:*' } }, /workspace:\*/],
  ['a file: peer dependency', { peerDependencies: { x: 'file:../x' } }, /file:/],
  [
    'a pinned publish registry',
    { publishConfig: { access: 'public', registry: 'https://example.test/' } },
    /registry/,
  ],
  ['restricted access', { publishConfig: { access: 'restricted' } }, /access/],
  [
    'a repository other than the one publishing',
    { repository: { type: 'git', url: 'git+https://github.com/someone/else.git' } },
    /repository/,
  ],
  ['a prerelease version', { version: '1.2.3-beta.1' }, /prerelease/],
]) {
  test(`pack refuses ${label}`, async () => {
    const base = scratch();
    const dir = makePackage(base, '@butshouldwe/cypher', overrides);
    const r = await run(['pack', join(base, 'release'), '--repository', REPO, dir]);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, reason);
  });
}

test('pack refuses a public package other than Cypher', async () => {
  const base = scratch();
  const dir = makePackage(base, '@butshouldwe/other');
  const r = await run(['pack', join(base, 'release'), '--repository', REPO, dir]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /only @butshouldwe\/cypher/);
});

test('pack refuses more than one release target', async () => {
  const base = scratch();
  const dir = makePackage(base, '@butshouldwe/cypher');
  const r = await run(['pack', join(base, 'release'), '--repository', REPO, dir, dir]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /one package/);
});

test('pack refuses an output directory that already holds files', async () => {
  const base = scratch();
  const dir = makePackage(base, '@butshouldwe/cypher');
  const out = join(base, 'release');
  mkdirSync(out);
  writeFileSync(join(out, 'stale.tgz'), 'old');
  const r = await run(['pack', out, '--repository', REPO, dir]);
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /not empty/);
});

// ------------------------------------------------------------- publish

test('stage fixtures ignore ambient setup-node credentials but explicit tokens still fail', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  const prior = process.env.NODE_AUTH_TOKEN;
  try {
    process.env.NODE_AUTH_TOKEN = 'XXXXX-setup-node-placeholder';
    const r = await run(['stage', out, '--dry-run'], {
      env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
    });
    assert.equal(r.code, 0, r.stderr);
    assert.equal(npm.calls().length, 0);
    const denied = await run(['stage', out, '--dry-run'], {
      env: {
        ...npm.env,
        RELEASE_MANIFEST: JSON.stringify(manifest),
        NODE_AUTH_TOKEN: 'fixture-token',
      },
    });
    assert.notEqual(denied.code, 0);
    assert.match(denied.stderr, /stored npm token forbidden \(NODE_AUTH_TOKEN\)/);
    assert.equal(npm.calls().length, 0);
  } finally {
    if (prior === undefined) delete process.env.NODE_AUTH_TOKEN;
    else process.env.NODE_AUTH_TOKEN = prior;
  }
});

test('stage refuses malformed successful registry dist answers before publishing', async () => {
  const { base, out, manifest } = await packCypher();
  for (const present of [
    null,
    false,
    0,
    '',
    true,
    1,
    'unexpected',
    [],
    {},
    { integrity: 'wrong' },
  ]) {
    const npm = stubNpm(base, {
      state: { '@butshouldwe/cypher@1.2.3': { present } },
    });
    const r = await run(['stage', out], {
      env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
    });
    assert.notEqual(r.code, 0, JSON.stringify(present));
    assert.match(r.stderr, /registry (state unknown|integrity mismatch)/, JSON.stringify(present));
    assert.equal(stageCalls(npm.calls).length, 0, JSON.stringify(present));
  }
});

test('stage sends Cypher without approving or reading it back', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(npm.calls(), [
    ['--version'],
    ...manifest.flatMap((e) => [
      [
        'view',
        `${e.name}@${e.version}`,
        'dist',
        '--json',
        '--registry',
        'https://registry.npmjs.org/',
      ],
      [
        'stage',
        'publish',
        join(out, e.file),
        '--ignore-scripts',
        '--access',
        'public',
        '--registry',
        'https://registry.npmjs.org/',
        '--json',
      ],
    ]),
  ]);
  assert.match(r.stdout, /staged @butshouldwe\/cypher@1\.2\.3: stage-fixture-id/);
  assert.match(r.stdout, /staged=1 skipped=0 dry_run=false/);
});

test('stage stops on a rejected upload', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base, { failStage: true });
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.notEqual(r.code, 0);
  assert.deepEqual(
    stageCalls(npm.calls).map((a) => basename(a[2])),
    [manifest[0].file],
  );
});

for (const [label, response] of [
  ['missing', {}],
  ['empty', { stageId: '' }],
  ['non-string', { stageId: 123 }],
]) {
  test(`stage stops when the stage ID is ${label}`, async () => {
    const { base, out, manifest } = await packCypher();
    const [first] = manifest;
    const npm = stubNpm(base, { staged: { [first.name]: response } });
    const r = await run(['stage', out], {
      env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
    });
    assert.deepEqual(
      stageCalls(npm.calls).map((a) => basename(a[2])),
      [first.file],
    );
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /@butshouldwe\/cypher@1\.2\.3: staging returned no ID/);
  });
}

test('stage refuses a tarball that does not match the build digest', async () => {
  const { base, out, manifest } = await packCypher();
  writeFileSync(join(out, manifest[0].file), 'tampered');
  const npm = stubNpm(base, {
    state: { '@butshouldwe/cypher@1.2.3': 'E404' },
  });
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /sha256/);
  assert.equal(stageCalls(npm.calls).length, 0);
});

test('stage refuses a tarball whose package.json disagrees with the manifest', async () => {
  const { base, out, manifest } = await packCypher();
  const lying = manifest.map((e, i) => (i === 0 ? { ...e, version: '1.2.4' } : e));
  const npm = stubNpm(base);
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(lying) },
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /package\.json/);
  assert.equal(stageCalls(npm.calls).length, 0);
});

test('stage accepts only one Cypher entry before calling npm', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  const [entry] = manifest;
  for (const entries of [[entry, entry], [{ ...entry, name: '@butshouldwe/other' }]]) {
    const r = await run(['stage', out], {
      env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(entries) },
    });
    assert.equal(r.code, 1);
    assert.match(r.stderr, /only @butshouldwe\/cypher/);
    assert.deepEqual(npm.calls(), []);
  }
});

test('stage refuses a manifest file name that leaves the release directory', async () => {
  const { base, out, manifest } = await packCypher();
  copyFileSync(join(out, manifest[0].file), join(base, 'alpha.tgz'));
  const escaping = manifest.map((e, i) => (i === 0 ? { ...e, file: '../alpha.tgz' } : e));
  const npm = stubNpm(base);
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(escaping) },
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /file/);
  assert.equal(npm.calls().length, 0);
});

test('stage refuses to run without the build manifest', async () => {
  const { base, out } = await packCypher();
  const npm = stubNpm(base);
  const r = await run(['stage', out], { env: { ...npm.env, RELEASE_MANIFEST: '' } });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /RELEASE_MANIFEST/);
  assert.equal(npm.calls().length, 0);
});

for (const name of [
  'NODE_AUTH_TOKEN',
  'NPM_TOKEN',
  'npm_config_//registry.npmjs.org/:_authToken',
]) {
  test(`stage refuses a long-lived token in ${name}`, async () => {
    const { base, out, manifest } = await packCypher();
    const npm = stubNpm(base, {
      state: { '@butshouldwe/cypher@1.2.3': 'E404' },
    });
    const r = await run(['stage', out], {
      env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest), [name]: 'npm_canary_value' },
    });
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /token/i);
    assert.doesNotMatch(r.stderr + r.stdout, /npm_canary_value/);
    assert.equal(stageCalls(npm.calls).length, 0);
  });
}

test('stage refuses an npm older than trusted publishing needs', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base, { version: '11.14.9', state: { '@butshouldwe/cypher@1.2.3': 'E404' } });
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /11\.15\.0/);
  assert.equal(stageCalls(npm.calls).length, 0);
});

test('stage skips an identical version already on the registry', async () => {
  const { base, out, manifest } = await packCypher();
  const srv = await tarballServer(out);
  try {
    const npm = stubNpm(base, {
      state: {
        '@butshouldwe/cypher@1.2.3': {
          present: { integrity: manifest[0].integrity, tarball: srv.registry + manifest[0].file },
        },
      },
    });
    const r = await run(['stage', out, '--registry', srv.registry], {
      env: { ...npm.env, GITHUB_ACTIONS: '', RELEASE_MANIFEST: JSON.stringify(manifest) },
    });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(stageCalls(npm.calls), []);
    assert.match(r.stdout, /@butshouldwe\/cypher@1\.2\.3 already published \(same bytes\)/);
  } finally {
    await srv.close();
  }
});

test('stage stops when the registry state is unknown, not absent', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base, { state: { '@butshouldwe/cypher@1.2.3': 'EBROKEN' } });
  const r = await run(['stage', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.notEqual(r.code, 0);
  assert.equal(stageCalls(npm.calls).length, 0);
});

for (const mismatch of ['metadata', 'bytes', 'origin']) {
  test(`stage refuses an existing version with mismatched ${mismatch}`, async () => {
    const { base, out, manifest } = await packCypher();
    const [first] = manifest;
    const srv = await tarballServer(out, mismatch === 'bytes' ? first.file : undefined);
    try {
      const npm = stubNpm(base, {
        state: {
          '@butshouldwe/cypher@1.2.3': {
            present: {
              integrity: mismatch === 'metadata' ? 'wrong' : first.integrity,
              tarball:
                (mismatch === 'origin' ? 'https://example.invalid/' : srv.registry) + first.file,
            },
          },
        },
      });
      const r = await run(['stage', out, '--registry', srv.registry], {
        env: { ...npm.env, GITHUB_ACTIONS: '', RELEASE_MANIFEST: JSON.stringify(manifest) },
      });
      assert.notEqual(r.code, 0);
      assert.match(r.stderr, mismatch === 'origin' ? /tarball URL/ : /integrity mismatch/);
      assert.equal(stageCalls(npm.calls).length, 0);
    } finally {
      await srv.close();
    }
  });
}

test('dry run checks the tarballs locally without invoking npm', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  const r = await run(['stage', out, '--dry-run'], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(npm.calls(), []);
  assert.match(r.stdout, /staged=0 skipped=0 dry_run=true/);
});

test('legacy direct publishing mode is not available', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  const r = await run(['publish', out], {
    env: { ...npm.env, RELEASE_MANIFEST: JSON.stringify(manifest) },
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /usage/);
  assert.deepEqual(npm.calls(), []);
});

test('real staging to public npm is confined to the main release workflow', async () => {
  const { base, out, manifest } = await packCypher();
  const npm = stubNpm(base);
  for (const context of [
    { GITHUB_ACTIONS: '' },
    { GITHUB_REF: 'refs/heads/release-branch' },
    { GITHUB_WORKFLOW_REF: `${REPO}/.github/workflows/other.yml@refs/heads/main` },
  ]) {
    const r = await run(['stage', out], {
      env: { ...npm.env, ...context, RELEASE_MANIFEST: JSON.stringify(manifest) },
    });
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, /main release workflow/);
    assert.deepEqual(npm.calls(), []);
  }
});

// ------------------------------------------------------ workflow policy
//
// The workflow is plain YAML that this repo owns. These checks read it as
// text, split by job, so a reformat that hides a rule fails here first.

const workflow = readFileSync(workflowPath, 'utf8');
const code = workflow
  .split('\n')
  .map((l) => l.replace(/(^|\s)#.*$/, ''))
  .join('\n');

function jobBlock(name) {
  const lines = code.split('\n');
  const start = lines.findIndex((l) => l === `  ${name}:`);
  assert.notEqual(start, -1, `job ${name} not found`);
  let end = lines.findIndex((l, i) => i > start && /^ {2}[A-Za-z0-9_-]+:\s*$/.test(l));
  if (end === -1) end = lines.length;
  return lines.slice(start, end).join('\n');
}

test('workflow: no stored npm credential of any kind', () => {
  assert.doesNotMatch(code, /secrets\./);
  assert.doesNotMatch(code, /NPM_TOKEN|NODE_AUTH_TOKEN|_authToken/);
  assert.doesNotMatch(
    code,
    /registry-url:/,
    'setup-node registry-url writes a token placeholder .npmrc',
  );
});

test('workflow: only the gated publish job can mint an OIDC token', () => {
  assert.match(code, /^permissions: \{\}$/m);
  assert.equal(code.match(/id-token:\s*write/g)?.length, 1);
  const publish = jobBlock('publish');
  assert.match(publish, /^ {4}environment: npm-release$/m);
  assert.match(publish, /^ {6}id-token: write$/m);
  assert.match(publish, /^ {4}needs: build$/m);
  assert.match(
    publish,
    /^ {4}if: \$\{\{ !inputs\.dry_run && github\.ref == 'refs\/heads\/main' \}\}$/m,
  );
  assert.doesNotMatch(jobBlock('build'), /id-token|environment:/);
});

test('workflow: the token-holding job installs only pinned npm and stages the inspected bytes', () => {
  const publish = jobBlock('publish');
  assert.match(publish, /npm install --global --ignore-scripts npm@11\.21\.3$/m);
  assert.doesNotMatch(
    publish.replace('npm install --global --ignore-scripts npm@11.21.3', ''),
    /pnpm|npm (ci|install)|install-run-rush|action-setup/,
  );
  assert.doesNotMatch(code, /\bnpm (?:publish|dist-tags?)\b/);
  assert.match(jobBlock('build'), /release-npm\.mjs stage .* --dry-run$/m);
  assert.match(publish, /node scripts\/release-npm\.mjs stage "\$RUNNER_TEMP\/release"$/m);
  assert.match(publish, /RELEASE_MANIFEST: \$\{\{ needs\.build\.outputs\.manifest \}\}/);
});

test('workflow: manual trigger only, dry run by default', () => {
  assert.match(code, /^on:\n {2}workflow_dispatch:\n/m);
  assert.doesNotMatch(
    code,
    /^\s+(push|pull_request|pull_request_target|release|schedule|workflow_run):/m,
  );
  assert.match(code, /dry_run:\n(?: {8}.*\n)*? {8}default: true\n/);
});

test('workflow: no caches and every action pinned to a commit', () => {
  assert.doesNotMatch(code, /actions\/cache|^\s+cache:/m);
  const setups = code.match(/uses: actions\/setup-node@/g) ?? [];
  assert.equal((code.match(/package-manager-cache: false/g) ?? []).length, setups.length);
  const uses = [...code.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
  assert.ok(uses.length > 0);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, `${u} is not pinned to a commit`);
  for (const m of code.matchAll(/uses: actions\/checkout@[0-9a-f]{40}\n((?: {8}.*\n)*)/g)) {
    assert.match(m[1], /persist-credentials: false/);
  }
});

test('workflow: packs only Cypher', () => {
  const m =
    /node scripts\/release-npm\.mjs pack "\$RUNNER_TEMP\/release" --repository "\$GITHUB_REPOSITORY" \\\n((?:\s+\S+ \\\n)*\s+\S+)\n/.exec(
      code,
    );
  assert.ok(m, 'pack invocation not found');
  const packages = m[1].split(/\s*\\\n\s*|\s+/).filter(Boolean);
  for (const dir of packages) {
    const pkg = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
    assert.ok(!pkg.private, `${dir} is private`);
  }
  assert.deepEqual(packages, RELEASE_PACKAGES);
  assert.doesNotMatch(code, /--registry/);
});
