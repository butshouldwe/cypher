import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ScrollProgress } from './scroll-progress';

describe('ScrollProgress', () => {
  it('stays decorative: aria-hidden, pointer-transparent, accent fill inside', () => {
    const { container } = render(<ScrollProgress />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.className).toContain('pointer-events-none');
    expect(root.querySelector('.cy-scroll-progress')).not.toBeNull();
  });

  it('rides the root scroll timeline and hides (never lies) without support', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const progressRule = css.slice(css.indexOf('.cy-scroll-progress {'));
    expect(progressRule).toContain('animation-timeline: scroll(root block)');
    const supportsBlock = css.slice(css.indexOf('@supports not (animation-timeline: scroll())'));
    expect(supportsBlock).toContain('.cy-scroll-progress');
    expect(supportsBlock.slice(0, supportsBlock.indexOf('}'))).toContain('display: none');
  });
});
