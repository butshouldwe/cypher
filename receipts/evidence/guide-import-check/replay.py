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
MANIFEST = Path('packages/cypher/package.json')
COMMAND = ['node', 'apps/docs/src/check-guide-imports.mjs']
ENV = {**os.environ, 'npm_config_offline': 'true', 'NO_COLOR': '1', 'CI': '1'}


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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('case', choices=['base', 'name', 'subpath', 'syntax', 'export-map'])
    case = parser.parse_args().case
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
        if case == 'base':
            for path in (DOC, THEMES):
                (root / path).write_bytes(git('show', f'{BASE}:{path}'))
            print('Replayed unchanged guides from the base commit.', flush=True)
            run(COMMAND, root, 1, [
                'GettingStarted.mdx:10: "@cypher/react"',
                'GettingStarted.mdx:10: "ThemeToggle"',
                'GettingStarted.mdx:11: "@cypher/react/styles.css"',
                'GettingStarted.mdx:23: "@cypher/react"',
                'GettingStarted.mdx:56: "@cypher/react"',
                'Themes.mdx:56: "@cypher/react"',
                'checked 6 guides, 6 code blocks, 7 findings.',
            ])
            paths = (DOC, THEMES)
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