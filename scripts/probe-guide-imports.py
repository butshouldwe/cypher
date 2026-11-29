#!/usr/bin/env python3
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
from io import BytesIO


BASE = '2718c4f6b2c8868cd693f5a177c523b778d512f9'
HEAD = Path.cwd()
GUIDES = Path('apps/docs/src')
DOC = GUIDES / 'GettingStarted.mdx'
THEMES = GUIDES / 'Themes.mdx'
AI_WORKFLOW = GUIDES / 'AIWorkflow.mdx'
MANIFEST = Path('packages/cypher/package.json')
CHECKER = GUIDES / 'check-guide-imports.mjs'
COMMAND = ['node', str(CHECKER)]
ENV = {**os.environ, 'npm_config_offline': 'true', 'NO_COLOR': '1', 'CI': '1'}

REVIEW_CONTROLS = {
    'install': (
        ('Install with pnpm add @cypher/react.\n', '@cypher/react'),
        ('Run `npm i --save-dev @cypher/react`.\n', '@cypher/react'),
    ),
    'namespace': (
        ("```tsx\nconst { ThemeToggle } = await import('@butshouldwe/cypher/ui');\n```\n", '"ThemeToggle" is not exported'),
        ("```tsx\nimport * as ui from '@butshouldwe/cypher/ui';\n<ui.ThemeToggle />;\n```\n", '"ThemeToggle" is not exported'),
    ),
    'jsx': (
        ('```tsx\nexport const Example = () => <ThemeToggle />;\n```\n', 'Unbound JSX component "ThemeToggle"'),
    ),
    'type-only': (
        ("```tsx\nimport type { Button } from '@butshouldwe/cypher/ui';\ntype T = typeof Button;\n```\n", '"Button" is not exported'),
    ),
}


CLEAN = ('0 findings.',)
BAD_SCOPE_LINE_1 = ('GuideImportControl.mdx:1: "@cypher/react" is not an allowed scoped package',)
BAD_SCOPE_LINE_2 = ('GuideImportControl.mdx:2: "@cypher/react" is not an allowed scoped package',)
SHELL_REFUSED = ('GuideImportControl.mdx:1: Unsupported code block language: sh',)
PYTHON_REFUSED = ('GuideImportControl.mdx:1: Unsupported code block language: python',)
SCOPED_CONTROLS = (
    ('`npm install` `@cypher/react`.\n', (0, CLEAN), (1, BAD_SCOPE_LINE_1)),
    ('Run npm install\n@cypher/react.\n', (0, CLEAN), (1, BAD_SCOPE_LINE_2)),
    ('Run pnpm --dir "./my app" add @cypher/react.\n', (0, CLEAN), (1, BAD_SCOPE_LINE_1)),
    ('The package is @cypher/react.\n', (0, CLEAN), (1, BAD_SCOPE_LINE_1)),
    ('```sh\npnpm add @cypher/react\n```\n', (1, SHELL_REFUSED), (1, BAD_SCOPE_LINE_2)),
    ('```python\n# @cypher/react\n```\n', (1, PYTHON_REFUSED), (1, PYTHON_REFUSED + BAD_SCOPE_LINE_2)),
    ('Run pnpm add @butshouldwe/cypher. Install a theme next.\n',
     (1, ('"Install" is not an allowed package',)), (0, CLEAN)),
    ('Some teams add a theme, others install fonts.\n', (0, CLEAN), (0, CLEAN)),
    ('```sh\npnpm add @butshouldwe/cypher\n```\n', (1, SHELL_REFUSED), (0, CLEAN)),
    ('See `@storybook/addon-docs/blocks`.\n', (0, CLEAN), (0, CLEAN)),
    ('Use `@media`, or email docs@example.com.\n', (0, CLEAN), (0, CLEAN)),
)
URL_CONTROLS = (
    *((source + '\n', (0, CLEAN), (1, BAD_SCOPE_LINE_1 + ('1 findings.',))) for source in (
        '[pkg](https://www.npmjs.com/package/%40cypher/react)',
        '[pkg](https://www.npmjs.com/package/%40cypher%2Freact)',
        '![pkg](https://example.com/%40cypher%2Freact)',
        'See https://example.com/%40cypher%2freact.',
        '[pkg](packages/%40cypher%2Freact)',
    )),
    ('[pkg](https://www.npmjs.com/package/%40butshouldwe/cypher)\n', (0, CLEAN), (0, CLEAN)),
    ('[page](https://example.com/one%20two)\n', (0, CLEAN), (0, CLEAN)),
    ('[pkg](https://example.com/%E0%A4%A)\n', (0, CLEAN),
     (1, ('GuideImportControl.mdx:1: Malformed percent escape in guide URL', '1 findings.'))),
)


def git(*args):
    return subprocess.check_output(['git', *args], cwd=HEAD)


def run(command, root, status, expected):
    result = subprocess.run(command, cwd=root, env=ENV, check=False, capture_output=True, text=True, timeout=65)
    # Only checker results enter the report, not package-manager host details.
    lines = [line for line in result.stdout.splitlines() + result.stderr.splitlines()
             if line.startswith(('Guide imports:', 'apps/docs/src/'))]
    print(f'$ {" ".join(command)}', *lines, f'checker exit: {result.returncode}', sep='\n', flush=True)
    if result.returncode != status or any(not any(witness in line for line in lines) for witness in expected):
        raise SystemExit('Unexpected verdict or missing diagnostic')


def paired_review(case, root, before_ref):
    checker = root / CHECKER
    previous = git('show', f'{before_ref}:{CHECKER}')
    current = checker.read_bytes()
    if previous == current:
        raise SystemExit('Before and current checker bytes must differ')
    fixture = root / GUIDES / 'GuideImportControl.mdx'
    if case in ('scoped', 'url'):
        controls = SCOPED_CONTROLS if case == 'scoped' else URL_CONTROLS
    else:
        positive = case == 'type-only'
        controls = [
            (source, (int(positive), (witness,) if positive else CLEAN),
             (int(not positive), CLEAN if positive else (witness,)))
            for source, witness in REVIEW_CONTROLS[case]
        ]
    for source, before, after in controls:
        fixture.write_text(source)
        print(f'Planted in {fixture.name}:\n{source}', flush=True)
        checker.write_bytes(previous)
        print('Before: reviewed checker', flush=True)
        run(COMMAND, root, *before)
        checker.write_bytes(current)
        print('After: current checker, identical fixture', flush=True)
        run(COMMAND, root, *after)
        fixture.unlink()


def main():
    parser = argparse.ArgumentParser()
    paired = {'scoped', 'url', *REVIEW_CONTROLS}
    parser.add_argument('case', choices=['base', 'name', 'subpath', 'syntax', 'export-map', *sorted(paired)])
    parser.add_argument('--before-ref', help='reviewed checker revision for a paired control')
    args = parser.parse_args()
    case = args.case
    if case in paired and not args.before_ref:
        parser.error('paired controls require --before-ref')
    with tempfile.TemporaryDirectory(prefix='cypher-guide-control-') as temporary:
        root = Path(temporary)
        with tarfile.open(fileobj=BytesIO(git('archive', 'HEAD')), mode='r:') as archive:
            archive.extractall(root, filter='data')
        result = subprocess.run(['pnpm', 'install', '--offline', '--frozen-lockfile'], cwd=root, env=ENV, capture_output=True, timeout=65)
        if result.returncode != 0:
            raise SystemExit('Fixture install failed: ' + result.stderr.decode())
        shutil.copytree(HEAD / 'packages/cypher/dist', root / 'packages/cypher/dist')
        print(f'Disposable fixture: {case}', flush=True)
        clean = ['checked 6 guides, 5 code blocks, 0 findings.']
        run(COMMAND, root, 0, clean)
        if case in paired:
            paired_review(case, root, args.before_ref)
            paths = ()
        elif case == 'base':
            for path in (DOC, THEMES, AI_WORKFLOW):
                (root / path).write_bytes(git('show', f'{BASE}:{path}'))
            print('Replayed unchanged guides from the base commit.', flush=True)
            run(COMMAND, root, 1, [
                'GettingStarted.mdx:10: "@cypher/react"',
                'GettingStarted.mdx:10: "ThemeToggle"',
                'GettingStarted.mdx:11: "@cypher/react/styles.css"',
                'GettingStarted.mdx:23: "@cypher/react"',
                'GettingStarted.mdx:56: "@cypher/react"',
                'Themes.mdx:56: "@cypher/react"',
                'AIWorkflow.mdx:13: "@storybook/addon-mcp"',
                'checked 6 guides, 6 code blocks, 13 findings.',
            ])
            paths = (DOC, THEMES, AI_WORKFLOW)
        elif case == 'export-map':
            import json
            manifest = json.loads((root / MANIFEST).read_text())
            del manifest['exports']
            (root / MANIFEST).write_text(json.dumps(manifest))
            run(COMMAND, root, 1, ['Cannot read the @butshouldwe/cypher export map'])
            paths = (MANIFEST,)
        else:
            mutated = GUIDES / 'GuideImportControl.mdx'
            source, witness = {
                'name': ("import { NoSuchGuideExport } from '@butshouldwe/cypher/ui';", '"NoSuchGuideExport" is not exported'),
                'subpath': ("import '@butshouldwe/cypher/no-such-guide-entry';", '"@butshouldwe/cypher/no-such-guide-entry" does not resolve'),
                'syntax': ('const BrokenGuideSnippet =', 'Cannot parse tsx code block'),
            }[case]
            (root / mutated).write_text(f'```tsx\n{source}\n```\n')
            print(f'Planted {case}: {source}', flush=True)
            run(['pnpm', '-C', 'apps/docs', 'test'] if case == 'name' else COMMAND, root, 1,
                [f'{mutated}:2: {witness}', 'checked 7 guides, 6 code blocks, 1 findings.'])
            (root / mutated).unlink()
            paths = ()
        for path in paths:
            (root / path).write_bytes(git('show', f'HEAD:{path}'))
        print('Reverted fixture inputs.', flush=True)
        run(COMMAND, root, 0, clean)


if __name__ == '__main__':
    main()