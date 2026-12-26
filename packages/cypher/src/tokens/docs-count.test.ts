import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stableThemeIds, themeIds } from './tokens.gen';

const docs = {
  'apps/docs/src/Themes.mdx': readFileSync('../../apps/docs/src/Themes.mdx', 'utf8'),
  'apps/docs/src/Welcome.mdx': readFileSync('../../apps/docs/src/Welcome.mdx', 'utf8'),
  'apps/docs/src/DesignTokens.mdx': readFileSync('../../apps/docs/src/DesignTokens.mdx', 'utf8'),
} as const;

type DocPath = keyof typeof docs;

interface CountClaim {
  file: DocPath;
  label: string;
  pattern: RegExp;
  expected: number;
}

const totalThemes = themeIds.length;
const stableThemes = stableThemeIds.length;
const experimentalThemes = totalThemes - stableThemes;
const count = String.raw`(?<count>\d+|[a-z]+(?:-[a-z]+)?)`;

const claims: CountClaim[] = [
  {
    file: 'apps/docs/src/Themes.mdx',
    label: 'complete themes',
    pattern: new RegExp(`\\b${count} complete themes:`, 'i'),
    expected: totalThemes,
  },
  {
    file: 'apps/docs/src/Themes.mdx',
    label: 'stable worlds in the introduction',
    pattern: new RegExp(`\\b${count} \\*\\*stable\\*\\* worlds\\b`, 'i'),
    expected: stableThemes,
  },
  {
    file: 'apps/docs/src/Themes.mdx',
    label: 'experimental worlds in the introduction',
    pattern: new RegExp(`\\band ${count} more\\s+\\*\\*experimental\\*\\* worlds\\b`, 'i'),
    expected: experimentalThemes,
  },
  {
    file: 'apps/docs/src/Themes.mdx',
    label: 'stable worlds heading',
    pattern: new RegExp(`## The ${count} stable worlds\\b`, 'i'),
    expected: stableThemes,
  },
  {
    file: 'apps/docs/src/Themes.mdx',
    label: 'experimental worlds summary',
    pattern: new RegExp(`\\bThe ${count}\\s+experimental worlds\\b`, 'i'),
    expected: experimentalThemes,
  },
  {
    file: 'apps/docs/src/Welcome.mdx',
    label: 'themes',
    pattern: new RegExp(`\\b${count} themes,`, 'i'),
    expected: totalThemes,
  },
  {
    file: 'apps/docs/src/Welcome.mdx',
    label: 'stable themes',
    pattern: new RegExp(`themes, ${count} stable and`, 'i'),
    expected: stableThemes,
  },
  {
    file: 'apps/docs/src/Welcome.mdx',
    label: 'experimental themes',
    pattern: new RegExp(`stable and ${count} experimental,`, 'i'),
    expected: experimentalThemes,
  },
  {
    file: 'apps/docs/src/DesignTokens.mdx',
    label: 'semantic token theme coverage',
    pattern: new RegExp(`\\ball ${count} themes with zero changes\\b`, 'i'),
    expected: totalThemes,
  },
  {
    file: 'apps/docs/src/DesignTokens.mdx',
    label: 'theme rework multiplier',
    pattern: new RegExp(`×\\s*${count} themes of rework\\b`, 'i'),
    expected: totalThemes,
  },
];

const WORD_COUNTS: Readonly<Record<string, number>> = {
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
  'twenty-one': 21,
  'twenty-two': 22,
  'twenty-three': 23,
  'twenty-four': 24,
  'twenty-five': 25,
};

function parseCount(raw: string, file: DocPath, label: string): number {
  if (/^\d+$/.test(raw)) return Number(raw);

  const parsed = WORD_COUNTS[raw.toLowerCase()];
  if (parsed === undefined) {
    throw new Error(`${file}: unsupported count "${raw}" in ${label}`);
  }
  return parsed;
}

describe('generated theme counts stay true in docs', () => {
  it.each(claims)('$file: $label', ({ file, label, pattern, expected }) => {
    const match = docs[file].match(pattern);
    const raw = match?.groups?.['count'];
    if (!raw) throw new Error(`${file}: missing ${label} count claim`);

    const actual = parseCount(raw, file, label);
    expect(actual, `${file}: ${label} says ${actual}; generated count is ${expected}`).toBe(
      expected,
    );
  });
});
