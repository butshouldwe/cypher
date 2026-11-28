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
});
