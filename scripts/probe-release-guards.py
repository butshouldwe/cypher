"""Remove each release guard in an isolated copy; its named tests must fail."""

import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent.parent
RELEASE = 'scripts/release-npm.mjs'
TESTS = 'scripts/release-npm.test.mjs'
WORKFLOW = '.github/workflows/publish.yml'
STAGE_COMMAND = (
    'stage sends Cypher without approving or reading it back'
)
OIDC_JOB = 'workflow: only the gated publish job can mint an OIDC token'
PINNED_NPM = (
    'workflow: the token-holding job installs only pinned npm '
    'and stages the inspected bytes'
)
NPM_INSTALL = '        run: npm install --global --ignore-scripts npm@11.21.3\n'

# The tests replace npm on PATH for staging and serve fixtures only on loopback.
MUTANTS = {
    RELEASE: [
        ('private', 'if (p.private)', 'if (false)', 'pack refuses a private package'),
        ('registry-pin', 'if (p.publishConfig?.registry)', 'if (false)',
         'pack refuses a pinned publish registry'),
        ('access', "if (p.publishConfig?.access !== 'public')", 'if (false)',
         'pack refuses restricted access'),
        ('repository', 'p.repository?.url !== `git+https://github.com/${repository}.git`',
         'false', 'pack refuses a repository other than the one publishing'),
        ('dependency-scheme', 'if (/^(workspace:|file:|link:)/.test(version))',
         'if (false)',
         ('pack refuses a workspace: dependency', 'pack refuses a file: peer dependency')),
        ('minimum-npm', "fail('npm >=11.15.0 required');", ';',
         'stage refuses an npm older than trusted publishing needs'),
        ('prerelease', "fail('invalid or prerelease version');", ';',
         'pack refuses a prerelease version'),
        ('manifest-required', "fail('RELEASE_MANIFEST is required');", ';',
         'stage refuses to run without the build manifest'),
        ('filename', "fail('invalid manifest file');", ';',
         'stage refuses a manifest file name that leaves the release directory'),
        ('output-empty', 'if (existsSync(dir) && readdirSync(dir).length)', 'if (false)',
         'pack refuses an output directory that already holds files'),
        ('sha256', "if (hash(bytes, 'sha256', 'hex') !== e.sha256)", 'if (false)',
         'stage refuses a tarball that does not match the build digest'),
        ('tarball-name', 'if (p.name !== e.name || p.version !== e.version)', 'if (false)',
         'stage refuses a tarball whose package.json disagrees with the manifest'),
        ('token',
         'value && /^(NODE_AUTH_TOKEN|NPM_TOKEN|NPM_AUTH_TOKEN)$|authToken/i.test(key)',
         'false', tuple(f'stage refuses a long-lived token in {name}' for name in (
             'NODE_AUTH_TOKEN', 'NPM_TOKEN', 'npm_config_//registry.npmjs.org/:_authToken',
         ))),
        ('registry-error', 'fail(`registry state unknown for ${spec}`);', 'return null;',
         'stage stops when the registry state is unknown, not absent'),
        ('registry-shape', "fail('invalid registry dist');", 'return null;',
         'stage refuses malformed successful registry dist answers before publishing'),
        ('downloaded-integrity',
         'sri(Buffer.from(await response.arrayBuffer())) !== entry.integrity', 'false',
         'stage refuses an existing version with mismatched bytes'),
        ('registry-integrity', 'if (dist?.integrity !== entry.integrity)', 'if (false)',
         'stage refuses an existing version with mismatched metadata'),
        ('stage-command', "            'stage',\n            'publish',",
         "            'stage',\n            'list',", STAGE_COMMAND),
        ('stage-no-scripts', "            '--ignore-scripts',\n", '', STAGE_COMMAND),
        ('stage-id', 'stagedPackages?.[e.name]?.stageId', 'stagedPackages?.stageId',
         STAGE_COMMAND),
        ('stage-id-rejection',
         "        if (typeof stageId !== 'string' || !stageId) "
         'fail(`${spec}: staging returned no ID`);\n', '',
         tuple(f'stage stops when the stage ID is {label}'
               for label in ('missing', 'empty', 'non-string'))),
        ('dry-no-npm', '    if (!dry) {', '    if (true) {',
         'dry run checks the tarballs locally without invoking npm'),
    ],
    WORKFLOW: [
        ('environment', '    environment: npm-release', '    environment: unprotected',
         OIDC_JOB),
        ('oidc', '      id-token: write', '      id-token: read', OIDC_JOB),
        ('main-only', "github.ref == 'refs/heads/main'", 'true', OIDC_JOB),
        ('dry-default', '        default: true', '        default: false',
         'workflow: manual trigger only, dry run by default'),
        ('credentials', '          persist-credentials: false',
         '          persist-credentials: true',
         'workflow: no caches and every action pinned to a commit'),
        ('npm-pin', 'npm@11.21.3', 'npm@11', PINNED_NPM),
        ('direct-publish', NPM_INSTALL,
         NPM_INSTALL + '      - run: npm publish\n', PINNED_NPM),
        ('dist-tag', NPM_INSTALL,
         NPM_INSTALL + '      - run: npm dist-tag add @butshouldwe/cypher@0.4.0 latest\n',
         PINNED_NPM),
    ],
    TESTS: [
        ('fixture-credentials',
         '!/^(NODE_AUTH_TOKEN|NPM_TOKEN|NPM_AUTH_TOKEN)$|authToken|'
         '^npm_config_/i.test(key)', 'true',
         'stage fixtures ignore ambient setup-node credentials '
         'but explicit tokens still fail'),
    ],
}


def run_tests(root, label, expected_failures=()):
    cmd = ['node', '--test', '--test-reporter=tap']
    if expected_failures:
        names = '|'.join(map(re.escape, expected_failures))
        cmd.append(f'--test-name-pattern=^(?:{names})$')
    run = subprocess.run(
        [*cmd, TESTS], cwd=root, stdin=subprocess.DEVNULL, capture_output=True,
        env=dict(os.environ, NODE_OPTIONS='', NODE_V8_COVERAGE='', NO_COLOR='1',
                 TMPDIR=str(root)),
        text=True, timeout=120,
    )
    rows = list(re.finditer(r'^(ok|not ok) \d+ - (.+)$', run.stdout, re.MULTILINE))
    counts = re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',
                        run.stdout, re.MULTILINE)
    failures = [row[2] for row in rows if row[1] == 'not ok']
    summary = dict(counts)
    expected_summary = {
        'tests': str(len(rows)), 'pass': str(len(rows) - len(failures)),
        'fail': str(len(failures)), 'cancelled': '0', 'skipped': '0', 'todo': '0',
    }
    failed_by_assertion = all(
        re.search(r"^  code: 'ERR_ASSERTION'$", run.stdout[row.end():end], re.MULTILINE)
        for row, end in zip(rows, [r.start() for r in rows[1:]] + [len(run.stdout)])
        if row[1] == 'not ok'
    )
    if (
        not rows or len(counts) != len(expected_summary) or summary != expected_summary
        or run.returncode != int(bool(expected_failures))
        or sorted(failures) != sorted(expected_failures)
        or (expected_failures and len(rows) != len(expected_failures))
        or not failed_by_assertion or re.search(r'^# Error:', run.stdout, re.MULTILINE)
    ):
        print(run.stdout, run.stderr)
        raise RuntimeError(f'{label}: expected the named TAP assertion failures only')
    return [row[2] for row in rows]


def main():
    with tempfile.TemporaryDirectory(prefix='release-mutants-') as tmp:
        root = Path(tmp)
        for file in MUTANTS:
            (root / file).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / file, root / file)
        manifest = Path('packages/cypher/package.json')
        (root / manifest).parent.mkdir(parents=True)
        shutil.copyfile(ROOT / manifest, root / manifest)
        baseline = run_tests(root, 'baseline')
        print(f'baseline: {len(baseline)} tests pass', flush=True)
        killed = 0
        for file, mutations in MUTANTS.items():
            path = root / file
            original = path.read_text()
            for name, old, new, selectors in mutations:
                killers = (selectors,) if isinstance(selectors, str) else selectors
                if not killers or any(baseline.count(test) != 1 for test in killers):
                    raise RuntimeError(f'{name}: missing or ambiguous baseline test name')
                expected_anchors = 2 if name == 'credentials' else 1
                if old == new or original.count(old) != expected_anchors:
                    raise RuntimeError(f'{name}: mutant anchor missing or ambiguous')
                path.write_text(original.replace(old, new))
                try:
                    run_tests(root, name, killers)
                finally:
                    path.write_text(original)
                killed += 1
                print(f'killed {name} (exit 1, ERR_ASSERTION):', flush=True)
                for test in killers:
                    print(f'  {test}', flush=True)
    print(f'{killed} mutants killed by named assertions; no registry uploads')


if __name__ == '__main__':
    main()
