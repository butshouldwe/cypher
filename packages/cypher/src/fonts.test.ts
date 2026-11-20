/*
 * Contract test for the font-name trap (twice-bitten: cypher's Storybook
 * and butshouldwe.com each hand-rolled a fix before this file existed).
 * fonts.css must register an @font-face for every family + style any
 * theme's `themeFonts` manifest (tokens.gen.ts) actually claims to ship —
 * under the EXACT name typography.families uses as its first choice.
 * A theme that adds a shipped family without registering the face here
 * would otherwise fail silently (fontsource's own CSS registers
 * '<Name> Variable', which no token references) — this test turns that
 * silent fallback into a loud CI failure.
 *
 * Deliberately NOT covered: bubblegum/daydream's first-choice display/body
 * families ('Baloo 2', 'Quicksand') are not in those themes' themeFonts
 * entries — per their theme notes, only Red Hat Mono is force-loaded for
 * them today ("so nothing 404s"), so those families intentionally have no
 * @font-face anywhere and must NOT be asserted here.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { themeFonts, themeIds, themes } from './tokens/tokens.gen';

// Not `import css from './fonts.css?raw'` — @tailwindcss/vite claims every
// .css import (query included) and returns compiled emptiness in the
// jsdom test environment. Read the raw file from the package cwd instead,
// same workaround as tokens/tokens-contract.test.ts.
const css = readFileSync('src/fonts.css', 'utf8');

interface ParsedFace {
  family: string;
  style: string;
}

function parseFontFaces(source: string): ParsedFace[] {
  const faces: ParsedFace[] = [];
  const blockRe = /@font-face\s*{([^}]*)}/g;
  for (const match of source.matchAll(blockRe)) {
    const block = match[1] ?? '';
    const family = block.match(/font-family:\s*'([^']+)'/)?.[1];
    const style = block.match(/font-style:\s*(\w+)/)?.[1];
    if (family && style) faces.push({ family, style });
  }
  return faces;
}

/** First-choice family name out of a families.* CSS stack, e.g. "'Literata', 'Literata Fallback', Georgia, serif" -> "Literata". */
function firstChoice(stack: string): string {
  const first = stack.split(',')[0]?.trim() ?? '';
  return first.replace(/^'|'$/g, '');
}

const declaredFaces = parseFontFaces(css);

describe('fonts.css contract', () => {
  it('registers every family + style themeFonts claims to ship, under the token name', () => {
    for (const id of themeIds) {
      const manifest = themeFonts[id];
      for (const { family, styles } of manifest) {
        for (const style of styles) {
          const match = declaredFaces.some(
            (face) => face.family === family && face.style === style,
          );
          expect(
            match,
            `theme "${id}" themeFonts claims "${family}" ships ${style}, but fonts.css has no matching @font-face`,
          ).toBe(true);
        }
      }
    }
  });

  it('only asserts a family whose theme manifest says it ships — the exact filter that keeps bubblegum/daydream green', () => {
    for (const id of themeIds) {
      const theme = themes[id] as {
        typography: { families: Record<'display' | 'body' | 'mono', string> };
      };
      const manifestFamilies = new Set(themeFonts[id].map((f) => f.family));
      for (const role of ['display', 'body', 'mono'] as const) {
        const family = firstChoice(theme.typography.families[role]);
        if (!manifestFamilies.has(family)) continue; // documented system-ui fallback, not a gap
        const hasFace = declaredFaces.some((face) => face.family === family);
        expect(
          hasFace,
          `theme "${id}" typography.families.${role} first choice "${family}" is claimed by themeFonts but has no @font-face in fonts.css`,
        ).toBe(true);
      }
    }
  });
});
