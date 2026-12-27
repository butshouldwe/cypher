/*
 * Contract tests for the generated token layer: the pieces components
 * lean on (elevation scale, motion gate) must exist for every theme in
 * themes.gen.css. Guards the emit pipeline, not the browser.
 */
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import { springCurve } from '../lib/spring';
import { stableThemeIds, themeIds, themes } from './tokens.gen';

// Not `import css from './themes.gen.css?raw'` — @tailwindcss/vite claims
// every .css import (query included) and returns compiled emptiness. And in
// the jsdom environment import.meta.url is http-scheme, so resolve from the
// package cwd instead.
const css = readFileSync('src/tokens/themes.gen.css', 'utf8');
const styles = readFileSync('src/styles.css', 'utf8');
const tailwindTheme = readFileSync('src/tokens/tailwind-theme.gen.css', 'utf8');

const themeBlock = (id: string) => {
  const start = css.indexOf(`[data-theme='${id}']`);
  const end = css.indexOf('}', start);
  return css.slice(start, end);
};

describe('token contract', () => {
  it('consumes the generated Tailwind theme mapping without handwritten copies', () => {
    expect(styles).toContain("@import './tokens/tailwind-theme.gen.css';");
    expect(styles).not.toContain('@theme inline');
    expect(tailwindTheme).toContain('@theme inline');
  });

  it.each([
    ['', '--cy-status-proposed'],
    ['@theme inline { --color-warning: var(--app-warning); }', '--app-warning'],
  ])('resolves text-warning with app theme "%s" to %s', async (appTheme, expected) => {
    const compiler = await compile(`${tailwindTheme}\n${appTheme}\n@tailwind utilities;`);
    expect(compiler.build(['text-warning'])).toContain(`color: var(${expected});`);
  });

  it('resolves every Tailwind mapping against every emitted theme', () => {
    const mappedTokenVars = new Set(
      [...tailwindTheme.matchAll(/var\((--cy-[a-z0-9-]+)\)/g)].map((match) => match[1]),
    );
    expect(mappedTokenVars.size).toBeGreaterThan(0);

    for (const id of themeIds) {
      const block = themeBlock(id);
      for (const tokenVar of mappedTokenVars) {
        expect(block, `${id} missing Tailwind target ${tokenVar}`).toContain(`${tokenVar}:`);
      }
    }
  });

  it('keeps the ten shipped themes stable — the tripwire', () => {
    // The shipped set must never shrink or reorder; Theme Frontier additions
    // are experimental-tier only and never enter the stable cycler set.
    expect(stableThemeIds).toEqual([
      'core',
      'architect',
      'bubblegum',
      'creation-engine',
      'crt-rain',
      'cypher',
      'daydream',
      'hermes',
      'marble-circuit',
      'teaching',
    ]);
    for (const id of themeIds) {
      if (stableThemeIds.includes(id)) continue;
      expect((themes[id] as { tier?: string }).tier, `${id} must be flagged experimental`).toBe(
        'experimental',
      );
    }
  });

  it.each(themeIds)('R2: emits all compact metrics for %s', (id) => {
    const block = themeBlock(id);
    expect(themes[id].typography.scale.compact).toBeDefined();
    for (const axis of ['size', 'leading', 'tracking', 'weight'] as const) {
      expect(block).toContain(
        `--cy-type-compact-${axis}: ${themes[id].typography.scale.compact[axis]};`,
      );
    }
  });

  it('every theme carries the full elevation scale', () => {
    for (const id of themeIds) {
      const block = themeBlock(id);
      for (const level of ['rest', 'raised', 'overlay', 'popover', 'toast']) {
        expect(block, `${id} missing --cy-shadow-${level}`).toContain(`--cy-shadow-${level}:`);
      }
    }
  });

  it('rhythm tokens ride the density multiplier; gutters and target floor do not', () => {
    for (const id of themeIds) {
      const block = themeBlock(id);
      expect(block).toMatch(/--cy-stack: calc\(.+ \* var\(--cy-density, 1\)\)/);
      expect(block).toMatch(/--cy-section-block: calc\(.+ \* var\(--cy-density, 1\)\)/);
      expect(block).not.toMatch(/--cy-page-inline: calc\(.+--cy-density/);
      expect(block).not.toMatch(/--cy-target-min: calc/);
    }
  });

  it('dark themes carry the focus glow layer; light themes stay two-layer', () => {
    const glow = 'color-mix(in srgb, var(--cy-accent) 38%, transparent)';
    for (const id of ['architect', 'cypher', 'hermes']) {
      expect(themeBlock(id), `${id} focus ring should glow`).toContain(glow);
    }
    for (const id of ['core', 'teaching']) {
      expect(themeBlock(id), `${id} focus ring should not glow`).not.toContain(glow);
    }
  });

  it('keeps the reduced-motion gate (--cy-motion) at the root', () => {
    expect(css).toContain('--cy-motion: calc(1 - var(--live-prefer-reduced-motion, 0))');
    expect(css).toMatch(/prefers-reduced-motion: reduce/);
  });

  it('carries the idle theatre thresholds (axis 11) at the root', () => {
    expect(css).toContain('--cy-idle-first: 45');
    expect(css).toContain('--cy-idle-theatre: 120');
  });

  it('emits the same spring settle durations used by the runtime adapter', () => {
    for (const id of themeIds) {
      const block = themeBlock(id);

      for (const kind of ['pop', 'settle'] as const) {
        const match = block.match(new RegExp(`--cy-spring-${kind}-dur: (\\d+)ms`));
        if (!match) throw new Error(`${id} missing --cy-spring-${kind}-dur`);

        const options =
          kind === 'pop' ? themes[id].motion.springPop : themes[id].motion.springSettle;
        const emittedDuration = Number(match[1]);
        const runtimeDuration = springCurve(options).durationMs;
        expect(Math.abs(emittedDuration - runtimeDuration), `${id} ${kind}`).toBeLessThanOrEqual(1);
      }
    }
  });
});
