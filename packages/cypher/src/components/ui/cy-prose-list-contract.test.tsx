/*
 * CYPHER-LIST-STYLING parity contract.
 *
 * Two halves:
 *  1. A text-level contract test on the shipped CSS itself (styles.css) —
 *     the marker vocabulary and token purity, read from the actual file
 *     that ships, not a re-typed copy. Mirrors tokens/tokens-contract.test.ts.
 *  2. A DOM-level structural-parity test proving <Prose> and bare
 *     `class="cy-prose"` markup resolve through the identical selector: the
 *     rendered <ul>/<ol>/<li> elements carry no per-element list styling of
 *     their own on either path, so all list appearance comes from the one
 *     shared `.cy-prose …` CSS block, never a second hand-maintained copy.
 *
 * Residual gap (documented, not silently skipped): jsdom's getComputedStyle
 * does not resolve `::marker` pseudo-element properties (content/color) or
 * evaluate CSS custom properties through a real cascade, and this package's
 * styles.css is never loaded into the jsdom document here (no bundler CSS
 * pipeline in the unit-test environment). So this file cannot assert "the
 * rendered marker is literally painted var(--cy-ink-faint)" the way a
 * browser-based visual test (Chromatic, the Storybook CssOnly story) can —
 * it asserts the strongest thing jsdom + static analysis together support:
 * the CSS text that will paint that marker exists, is token-pure, and is
 * the only place either rendering path could get it from.
 */
import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Prose } from './prose';

// Same trick as tokens-contract.test.ts: not a `?raw` import (the Tailwind
// Vite plugin claims .css imports and returns compiled emptiness in this
// environment) — read the shipped source file from the package cwd instead.
const css = readFileSync('src/styles.css', 'utf8');

const contractStart = css.indexOf('CYPHER-LIST-STYLING');
const contractBlock = css.slice(
  contractStart,
  css.indexOf('.cy-list-flag::marker', contractStart) + 400,
);

const LIST_MARKUP = `
  <ul>
    <li>Frame the question
      <ul><li>Map the system</li></ul>
    </li>
    <li>Pressure test</li>
  </ul>
  <ol>
    <li>Parse the brief</li>
    <li>Decide</li>
  </ol>
`;

describe('.cy-prose list contract — CSS text', () => {
  it('exists as one definition in the shipped stylesheet', () => {
    expect(contractStart).toBeGreaterThan(-1);
  });

  it('draws the hyphen bullet (never an em-dash, brand ban 58d1fff) in ink-faint', () => {
    expect(contractBlock).toContain(".cy-prose ul > li {\n  list-style-type: '- ';");
    expect(contractBlock).toContain('.cy-prose ul > li::marker {\n  color: var(--cy-ink-faint);');
    // The brand ban (58d1fff) is on the *rendered* marker glyph, not on
    // em-dashes in source comments (this codebase's own house style uses
    // them freely) — so scope the check to the actual marker values.
    const markerValues = contractBlock.match(/list-style-type:\s*'([^']*)'/g) ?? [];
    expect(markerValues.length).toBeGreaterThan(0);
    for (const value of markerValues) {
      expect(value).not.toContain('—');
    }
  });

  it('draws mono accent decimal ordinals for ol', () => {
    expect(contractBlock).toContain('.cy-prose ol > li {\n  list-style-type: decimal;');
    expect(contractBlock).toMatch(
      /\.cy-prose ol > li::marker \{\s*font-family: var\(--cy-font-mono\);\s*font-size: 0\.85em;\s*color: var\(--cy-accent\);/,
    );
  });

  it('shifts nested bullets to a mid-dot one level down', () => {
    expect(contractBlock).toContain(".cy-prose ul ul > li {\n  list-style-type: '· ';");
  });

  it('offers check/flag as opt-in item classes mirroring List (list.variants.ts affirm/flag tokens)', () => {
    expect(contractBlock).toContain('.cy-list-check');
    expect(contractBlock).toContain('color: var(--cy-affirm);');
    expect(contractBlock).toContain('.cy-list-flag');
    expect(contractBlock).toContain('color: var(--cy-flag);');
  });

  it('is token-pure: every color in the block is a --cy-* custom property, never a raw hex/rgb literal', () => {
    const colorDeclarations = contractBlock.match(/color:\s*[^;]+;/g) ?? [];
    expect(colorDeclarations.length).toBeGreaterThan(0);
    for (const decl of colorDeclarations) {
      expect(decl).toMatch(/color:\s*var\(--cy-[\w-]+\);/);
    }
  });
});

describe('.cy-prose list contract — Prose/bare-markup parity', () => {
  it('Prose carries the literal cy-prose class instead of a second, parallel definition', () => {
    const { getByTestId } = render(<Prose data-testid="p" />);
    expect(getByTestId('p').className.split(' ')).toContain('cy-prose');
  });

  it('renders identical, class-free list structure whether authored via <Prose> or bare class="cy-prose" markup', () => {
    // Path A: the React component.
    const { container: viaProse } = render(
      <Prose data-testid="prose" dangerouslySetInnerHTML={{ __html: LIST_MARKUP }} />,
    );
    // Path B: markup Prose doesn't author, hand-wrapped the way the PRD's
    // acceptance criterion describes ("class='cy-prose' in every stable
    // world") — no <Prose>, no React styling, just the shipped class name.
    const { container: viaBareClass } = render(
      <div
        className="cy-prose"
        data-testid="bare"
        dangerouslySetInnerHTML={{ __html: LIST_MARKUP }}
      />,
    );

    const listSelectors = ['ul', 'ol', 'li', 'ul ul', 'ul ul li'];
    for (const selector of listSelectors) {
      const proseEls = [...viaProse.querySelectorAll(selector)];
      const bareEls = [...viaBareClass.querySelectorAll(selector)];
      expect(proseEls.length, `${selector} count`).toBe(bareEls.length);
      proseEls.forEach((el, i) => {
        // Neither path puts a per-element class on ul/ol/li: nothing here
        // could drift between the two, because neither carries any styling
        // of its own — every rule that reaches these elements is the
        // shared `.cy-prose …` descendant selector in styles.css.
        expect(el.className, `${selector}[${i}] (Prose)`).toBe('');
        expect(bareEls[i]!.className, `${selector}[${i}] (bare)`).toBe('');
        expect(el.textContent).toBe(bareEls[i]!.textContent);
      });
    }
  });
});
