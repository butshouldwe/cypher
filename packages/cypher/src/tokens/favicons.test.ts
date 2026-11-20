import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs build script, no types
import { CURL, DOT, contrast, faviconSvg, loadThemes } from '../../scripts/emit-favicons.mjs';
import { themeIds } from './tokens.gen';

const markSource = readFileSync('src/components/brand/living-mark.tsx', 'utf8');
const committed = readdirSync('themes/favicons').filter((f) => f.endsWith('.svg'));

describe('theme favicons', () => {
  it('uses the LivingMark curl and dot centre', () => {
    expect(markSource).toContain(CURL);
    expect(markSource).toMatch(new RegExp(`cx[=:{\\s'"]*${DOT.cx}\\b`));
  });

  it('has exactly one favicon per theme', () => {
    expect(committed.map((f) => f.replace('.svg', '')).sort()).toEqual([...themeIds].sort());
  });

  it('committed output matches the generator', async () => {
    const themes = await loadThemes();
    const stale = themes
      .filter(
        (t: { id: string }) =>
          readFileSync(`themes/favicons/${t.id}.svg`, 'utf8') !== faviconSvg(t),
      )
      .map((t: { id: string }) => t.id);
    expect(stale).toEqual([]);
  });

  it('keeps the accent at 3:1 or more against the canvas', async () => {
    const themes = await loadThemes();
    const low = themes
      .filter((t: { accent: string; canvas: string }) => contrast(t.accent, t.canvas) < 3)
      .map((t: { id: string }) => t.id);
    expect(low).toEqual([]);
  });
});
