import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TracingBeam } from './tracing-beam';

describe('TracingBeam', () => {
  it('keeps the rail decorative and the prose in the tree', () => {
    const { container, getByText } = render(
      <TracingBeam>
        <p>the essay</p>
      </TracingBeam>,
    );
    expect(getByText('the essay')).toBeDefined();
    const rail = container.querySelector('[aria-hidden="true"]');
    expect(rail).not.toBeNull();
    expect(rail!.querySelector('.cy-tracing-progress')).not.toBeNull();
  });

  it('scroll-driven CSS carries reduced-motion and no-support fallbacks to the settled line', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toContain('animation-timeline: view()');
    const supportsBlock = css.slice(css.indexOf('@supports not (animation-timeline: view())'));
    expect(supportsBlock).toContain('.cy-tracing-progress');
    const reducedBlocks = css.split('@media (prefers-reduced-motion: reduce)').slice(1).join('\n');
    expect(reducedBlocks).toContain('.cy-tracing-progress');
  });
});
