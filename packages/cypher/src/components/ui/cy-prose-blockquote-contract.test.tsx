// TODO(token): allow 1px, 1px — fixture and contract values have no semantic token equivalent.
/*
 * CYPHER-BLOCKQUOTE-STYLING parity contract.
 *
 * Two halves, mirroring cy-prose-list-contract.test.tsx:
 *  1. A text-level contract test on the shipped CSS itself (styles.css) —
 *     the hanging-mark grammar and token purity, read from the actual file
 *     that ships, not a re-typed copy.
 *  2. A DOM-level structural-parity test proving <Prose> and bare
 *     `class="cy-prose"` markup resolve through the identical selector: the
 *     rendered <blockquote> carries no per-element styling of its own on
 *     either path, so all pull-quote appearance comes from the one shared
 *     `.cy-prose blockquote` CSS block, never a second hand-maintained copy.
 *
 * Residual gap (documented, not silently skipped — same posture as the list
 * contract test): jsdom's getComputedStyle does not resolve `::before`
 * pseudo-element properties (content/color/position) or evaluate CSS custom
 * properties through a real cascade, and this package's styles.css is never
 * loaded into the jsdom document here. So this file cannot assert "the
 * rendered mark is literally painted var(--cy-accent) at clamp(2.4rem,
 * 11cqw,3.4rem)" the way a browser-based visual test (Chromatic, the
 * Storybook CssOnly story) can — it asserts the strongest thing jsdom +
 * static analysis together support: the CSS text that will paint that mark
 * exists, is token-pure, and is the only place either rendering path could
 * get it from.
 */
import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Prose } from './prose';

// Same trick as cy-prose-list-contract.test.tsx: not a `?raw` import (the
// Tailwind Vite plugin claims .css imports and returns compiled emptiness in
// this environment) — read the shipped source file from the package cwd.
const css = readFileSync('src/styles.css', 'utf8');

const contractStart = css.indexOf('CYPHER-BLOCKQUOTE-STYLING');
const contractBlock = css.slice(
  contractStart,
  css.indexOf('.cy-prose blockquote:hover::before', contractStart) + 200,
);

const BLOCKQUOTE_MARKUP = `
  <blockquote>A benchmark is a claim about someone else's distribution.</blockquote>
`;

describe('.cy-prose blockquote contract — CSS text', () => {
  it('exists as one definition in the shipped stylesheet', () => {
    expect(contractStart).toBeGreaterThan(-1);
  });

  it('hangs the mark as a generated ::before, not an authored element', () => {
    expect(contractBlock).toContain('.cy-prose blockquote::before {');
    expect(contractBlock).toContain("content: '“';");
    expect(contractBlock).toContain('position: absolute;');
  });

  it('rules the top and bottom of the block, matching the ledger tone frame', () => {
    expect(contractBlock).toContain('border-top: 1px solid var(--cy-line-strong);');
    expect(contractBlock).toContain('border-bottom: 1px solid var(--cy-line-strong);');
  });

  it('sets the claim in the display face, italic, at display scale', () => {
    expect(contractBlock).toContain('font-family: var(--cy-font-display);');
    expect(contractBlock).toContain('font-style: italic;');
    expect(contractBlock).toMatch(/font-size:\s*clamp\(1\.15rem,\s*5cqw,\s*1\.5rem\);/);
  });

  it('paints the mark at accent, matching the ledger tone glyph scale', () => {
    expect(contractBlock).toMatch(/font-size:\s*clamp\(2\.4rem,\s*11cqw,\s*3\.4rem\);/);
    expect(contractBlock).toContain('color: var(--cy-accent);');
  });

  it('deepens the mark on hover, mirroring the group-hover flourish', () => {
    expect(contractBlock).toContain('.cy-prose blockquote:hover::before {');
    expect(contractBlock).toContain('color: var(--cy-accent-deep);');
  });

  it('is token-pure: every color in the block is a --cy-* custom property, never a raw hex/rgb literal', () => {
    const colorDeclarations = contractBlock.match(/\bcolor:\s*[^;]+;/g) ?? [];
    expect(colorDeclarations.length).toBeGreaterThan(0);
    for (const decl of colorDeclarations) {
      expect(decl).toMatch(/color:\s*var\(--cy-[\w-]+\);/);
    }
  });
});

describe('.cy-prose blockquote contract — Prose/bare-markup parity', () => {
  it('Prose carries the literal cy-prose class instead of a second, parallel definition', () => {
    const { getByTestId } = render(<Prose data-testid="p" />);
    expect(getByTestId('p').className.split(' ')).toContain('cy-prose');
  });

  it('renders an identical, class-free blockquote whether authored via <Prose> or bare class="cy-prose" markup', () => {
    // Path A: the React component.
    const { container: viaProse } = render(
      <Prose data-testid="prose" dangerouslySetInnerHTML={{ __html: BLOCKQUOTE_MARKUP }} />,
    );
    // Path B: markup Prose doesn't author, hand-wrapped the way the PRD's
    // acceptance criterion describes ("class='cy-prose' in every stable
    // world") — no <Prose>, no React styling, just the shipped class name.
    const { container: viaBareClass } = render(
      <div
        className="cy-prose"
        data-testid="bare"
        dangerouslySetInnerHTML={{ __html: BLOCKQUOTE_MARKUP }}
      />,
    );

    const proseBq = viaProse.querySelector('blockquote');
    const bareBq = viaBareClass.querySelector('blockquote');
    expect(proseBq).not.toBeNull();
    expect(bareBq).not.toBeNull();
    // Neither path puts a class on the <blockquote> itself: nothing here
    // could drift between the two, because neither carries any styling of
    // its own — every rule that reaches it is the shared `.cy-prose
    // blockquote` selector in styles.css.
    expect(proseBq!.className).toBe('');
    expect(bareBq!.className).toBe('');
    expect(proseBq!.textContent).toBe(bareBq!.textContent);
  });
});
