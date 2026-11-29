import { describe, expect, it } from 'vitest';
import { checkGuide } from './check-guide-imports.mjs';

const guide = (text) => checkGuide(text, 'Example.mdx');
const fence = (snippet, lang = 'tsx') => `\`\`\`${lang}\n${snippet}\n\`\`\`\n`;

describe('guide imports (R2: copyable public API)', () => {
  it('uses package exports for names, types, and style side effects', async () => {
    const source = [
      "import { Meta } from '@storybook/addon-docs/blocks';",
      '',
      fence(
        [
          "import React from 'react';",
          "import { Button as Action, type ButtonProps } from '@butshouldwe/cypher/ui';",
          "import '@butshouldwe/cypher/styles.css';",
          'export const action = <Action />;',
        ].join('\n'),
      ),
    ].join('\n');
    await expect(guide(source)).resolves.toEqual({ issues: [], fences: 1 });
  });

  it.each([
    [
      'unknown name',
      fence("import { NoSuchGuideExport } from '@butshouldwe/cypher/ui';"),
      'Example.mdx:2: "NoSuchGuideExport"',
    ],
    [
      'unknown subpath',
      fence("import '@butshouldwe/cypher/no-such-guide-entry';"),
      'Example.mdx:2: "@butshouldwe/cypher/no-such-guide-entry"',
    ],
    [
      'blocked internal entry',
      fence("import '@butshouldwe/cypher/entries/ui';"),
      'Example.mdx:2: "@butshouldwe/cypher/entries/ui"',
    ],
    [
      'syntax error',
      fence('const BrokenGuideSnippet ='),
      'Example.mdx:2: Cannot parse tsx code block',
    ],
    [
      'unsupported fence',
      fence('print(1)', 'python'),
      'Example.mdx:1: Unsupported code block language',
    ],
    [
      'untagged fence',
      fence('print(1)', ''),
      'Example.mdx:1: Unsupported code block language: (none)',
    ],
    [
      'MDX import',
      "# Example\n\nimport { WrongMeta } from '@storybook/addon-docs/blocks';\n",
      'Example.mdx:3: "WrongMeta"',
    ],
    [
      'value import of a type',
      fence("import { ButtonProps } from '@butshouldwe/cypher/ui';"),
      'Example.mdx:2: "ButtonProps"',
    ],
    [
      're-export',
      fence("export { UnknownGuideExport as Alias } from '@butshouldwe/cypher/ui';"),
      'Example.mdx:2: "UnknownGuideExport"',
    ],
    [
      'nonliteral module',
      fence('const load = () => import(path);'),
      'Example.mdx:2: Module specifier must be a string literal',
    ],
    [
      'rogue package',
      fence("import { ThemeToggle } from '@cypher/react';"),
      'Example.mdx:2: "ThemeToggle"',
    ],
  ])('rejects %s by name and location', async (_name, source, diagnostic) => {
    const { issues } = await guide(source);
    expect(issues.join('\n')).toContain(diagnostic);
  });

  it('checks both Markdown fence markers through nested block contexts', async () => {
    for (const marker of ['`', '~']) {
      for (const size of [3, 4, 6]) {
        for (const prefix of ['', '> ', '  ']) {
          const delimiter = marker.repeat(size);
          const source = [
            `${delimiter}ts`,
            "import { MissingGuideBinding as Local } from '@butshouldwe/cypher/ui';",
            delimiter,
          ]
            .map((line) => `${prefix}${line}`)
            .join('\n');
          const { issues, fences } = await guide(source);
          expect(fences).toBe(1);
          expect(issues).toEqual([expect.stringContaining('Example.mdx:2: "MissingGuideBinding"')]);
        }
      }
    }
  });

  it.each([
    ['plain install', 'Install with pnpm add @cypher/react.', '@cypher/react'],
    ['formatted install argument', 'Run npm install `@cypher/react`.', '@cypher/react'],
    ['formatted install verb', 'Run **pnpm add** @cypher/react.', '@cypher/react'],
    ['foreign flag cannot hide a package', '`npm i --filter @cypher/react`', '@cypher/react'],
    ['registry alias', '`npm i @butshouldwe/cypher@npm:@cypher/react`', '@cypher/react'],
    [
      'opaque namespace re-export',
      fence("export * as ui from '@butshouldwe/cypher/ui';"),
      'Cannot resolve namespace re-export',
    ],
    ['inline install', 'Use `npm i --save-dev @cypher/react`.', '@cypher/react'],
    ['multiple install arguments', '`yarn add react @cypher/react`', '@cypher/react'],
    [
      'flag with value',
      '`pnpm --filter docs add --registry=https://registry.npmjs.org @cypher/react`',
      '@cypher/react',
    ],

    [
      'dynamic destructuring',
      fence("const { ThemeToggle: Toggle } = await import('@butshouldwe/cypher/ui');"),
      '"ThemeToggle" is not exported',
    ],
    [
      'dynamic namespace',
      fence("const ui = await import('@butshouldwe/cypher/ui'); <ui.ThemeToggle />;"),
      '"ThemeToggle" is not exported',
    ],
    [
      'static namespace JSX',
      fence("import * as ui from '@butshouldwe/cypher/ui'; <ui.ThemeToggle />;"),
      '"ThemeToggle" is not exported',
    ],
    [
      'static namespace destructuring',
      fence("import * as ui from '@butshouldwe/cypher/ui'; const { ThemeToggle } = ui;"),
      '"ThemeToggle" is not exported',
    ],
    [
      'computed namespace',
      fence("import * as ui from '@butshouldwe/cypher/ui'; ui[key];"),
      'Cannot resolve namespace member',
    ],
    [
      'namespace escape',
      fence("import * as ui from '@butshouldwe/cypher/ui'; use(ui);"),
      'Cannot resolve namespace use',
    ],
    [
      'dynamic escape',
      fence("const pending = import('@butshouldwe/cypher/ui');"),
      'Cannot resolve dynamic import',
    ],
    [
      'MDX namespace',
      "import * as ui from '@butshouldwe/cypher/ui';\n\n<ui.ThemeToggle />\n",
      'Cannot resolve namespace',
    ],
    [
      'unbound JSX name',
      fence('export const Example = () => <ThemeToggle />;'),
      'Unbound JSX component "ThemeToggle"',
    ],
    [
      'unbound JSX member root',
      fence('export const Example = () => <ui.ThemeSwitcher />;'),
      'Unbound JSX component "ui"',
    ],
    [
      'out-of-scope JSX name',
      fence('function build() { const Foo = () => null; } <Foo />;'),
      'Unbound JSX component "Foo"',
    ],
  ])('rejects %s', async (_name, source, diagnostic) => {
    const { issues } = await guide(source);
    expect(issues.join('\n')).toContain(diagnostic);
  });

  it.each([
    ['install with versions', 'Use `pnpm i -D "@butshouldwe/cypher@latest" react@19`.'],
    ['install flags without packages', 'Run `npm install --ignore-scripts`.'],
    ['standalone install in prose', 'Run `npm install` to get started.'],
    [
      'namespace type member',
      fence("import * as ui from '@butshouldwe/cypher/ui'; type T = ui.ButtonProps;"),
    ],
    ['local JSX binding', fence('export const Example = (Widget) => <Widget />;')],
    [
      'dynamic destructuring',
      fence("const { Button: Action } = await import('@butshouldwe/cypher/ui'); <Action />;"),
    ],
    [
      'awaited member',
      fence("const Action = (await import('@butshouldwe/cypher/ui')).Button; <Action />;"),
    ],
    [
      'namespace members',
      fence("import * as ui from '@butshouldwe/cypher/ui'; const T = ui['Button']; <ui.Button />;"),
    ],
    [
      'local shadowing',
      fence(
        "import * as ui from '@butshouldwe/cypher/ui'; function Example(ui) { return <ui.Custom />; } <ui.Button />;",
      ),
    ],
    [
      'type-only value import',
      fence("import type { Button } from '@butshouldwe/cypher/ui'; type T = typeof Button;"),
    ],
  ])('accepts %s', async (_name, source) => {
    const { issues } = await guide(source);
    expect(issues).toEqual([]);
  });
});

describe('scoped package mentions (R1: wrong package in copyable guidance)', () => {
  it.each([
    ['//www.example.com/one%20two.', []],
    [
      '//www.npmjs.com/package/%40cypher/react',
      ['Example.mdx:2: "@cypher/react" is not an allowed scoped package in guides'],
    ],
    ['//www.npmjs.com/package/%E0%A4%A', ['Example.mdx:2: Malformed percent escape in guide URL']],
  ])('checks the source of a bare protocol-relative URL: %s', async (url, expected) => {
    const { issues } = await guide(`\nSee ${url}`);
    expect(issues).toEqual(expected);
  });

  it('uses the raw destination line for multiline links normalized by Markdown', async () => {
    const diagnostic = '"@cypher/react" is not an allowed scoped package in guides';
    for (const newline of ['\n', '\r\n', '\r']) {
      for (const indent of [' ', '\t']) {
        for (const path of ['packages/', 'packages/(v1)/']) {
          const destination = `${path}%40cypher%2Freact?a=1&amp;b=2`;
          const source = ['[pkg](', indent + destination, ')'].join(newline);
          const { issues } = await guide(source);
          expect(issues).toEqual([`Example.mdx:2: ${diagnostic}`]);
        }
      }
    }
  });

  it.each([
    ['image', '![pkg](\n packages/%40cypher%2Freact?a=1&amp;b=2\n)', 2],
    ['definition', '[pkg][id]\n\n[id]:\n packages/%40cypher%2Freact?a=1&amp;b=2', 4],
    ['blockquote', '> [pkg](\n> packages/%40cypher%2Freact?a=1&amp;b=2\n> )', 2],
  ])('locates the normalized destination of a multiline %s', async (_kind, source, line) => {
    const { issues } = await guide(source);
    expect(issues).toEqual([
      `Example.mdx:${line}: "@cypher/react" is not an allowed scoped package in guides`,
    ]);
  });

  it('checks a normalized destination once and resumes scanning after its raw end', async () => {
    const query = `${'a=1&amp;'.repeat(6)}b=@unexpected/inside`;
    const { issues } = await guide(`[pkg](\n packages/%40cypher%2Freact?${query}) @outside/pkg`);
    expect(issues).toEqual(
      ['@cypher/react', '@unexpected/inside', '@outside/pkg'].map(
        (name) => `Example.mdx:2: "${name}" is not an allowed scoped package in guides`,
      ),
    );
  });

  it('reports a malformed URL escape on the source line', async () => {
    const { issues } = await guide('\n[pkg](https://example.com/%E0%A4%A)');
    expect(issues).toEqual(['Example.mdx:2: Malformed percent escape in guide URL']);
  });
  it('reports the same root across suffixes, line endings, and positions', async () => {
    const root = '@unknown-scope/pkg.name_2';
    for (const newline of ['\n', '\r\n', '\r']) {
      for (const suffix of ['', '.', '@latest', '/entry@2.0.0']) {
        const source = ['', `A reference to ${root}${suffix}.`, '', `${root}${suffix}`].join(
          newline,
        );
        const { issues } = await guide(source);
        expect(issues).toEqual(
          [2, 4].map(
            (line) => `Example.mdx:${line}: "${root}" is not an allowed scoped package in guides`,
          ),
        );
      }
    }
  });

  it.each([
    ['split inline code', '`npm install` `@cypher/react`.', 1],
    ['soft line break', 'Run npm install\n@cypher/react.', 2],
    ['quoted prefix value', 'Run pnpm --dir "./my app" add @cypher/react.', 1],
    ['plain prose', 'The package is @cypher/react.', 1],
    ['shell fence', fence('pnpm add @cypher/react', 'sh'), 2],
    ['unknown fence', fence('# @cypher/react', 'python'), 2],
    ['link label', '[@cypher/react](https://example.com)', 1],
    ['link URL with subpath and version', '[package](https://example.com/@cypher/react/ui@1)', 1],
    ['encoded at sign in a link', '[pkg](https://www.npmjs.com/package/%40cypher/react)', 1],
    ['encoded slash in a link', '[pkg](https://www.npmjs.com/package/%40cypher%2Freact)', 1],
    ['encoded package in an image URL', '![pkg](https://example.com/%40cypher%2Freact)', 1],
    ['encoded package in a bare URL', 'See https://example.com/%40cypher%2freact.', 1],
    ['encoded package in a relative link', '[pkg](packages/%40cypher%2Freact)', 1],
    [
      'encoded package in a reference destination',
      '[pkg][target]\n\n[target]: packages/%40cypher%2Freact',
      3,
    ],
    ['MDX ESM', "export const target = '@cypher/react';", 1],
  ])('rejects %s at the package line', async (_name, source, line) => {
    const { issues } = await guide(source);
    expect(issues).toContainEqual(expect.stringContaining(`Example.mdx:${line}: "@cypher/react"`));
  });

  it.each([
    ['a sentence after a command', 'Run pnpm add @butshouldwe/cypher. Install a theme next.'],
    ['ordinary prose', 'Some teams add a theme, others install fonts.'],
    ['allowlisted external', 'See `@storybook/addon-docs/blocks`.'],
    ['CSS at-rule and email', 'Use `@media`, or email docs@example.com.'],
    ['unscoped mention', 'The text-only rule does not check `cypher-react`.'],
    ['encoded Cypher package URL', '[pkg](https://www.npmjs.com/package/%40butshouldwe/cypher)'],
    ['partly encoded Cypher package URL', '[pkg](packages/@butshouldwe/cyphe%72)'],
    ['unrelated URL escape', '[page](https://example.com/one%20two)'],
    ...['sh', 'bash', 'shell'].map((lang) => [lang, fence('pnpm add @butshouldwe/cypher', lang)]),
  ])('accepts %s', async (_name, source) => {
    const { issues } = await guide(source);
    expect(issues).toEqual([]);
  });
});
