import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ContainerScroll } from './container-scroll';

// Moved from tracing-beam.test.tsx so the component's tests sit beside it.
describe('ContainerScroll', () => {
  it('renders header and keeps the card content real', () => {
    const { getByText } = render(
      <ContainerScroll header={<span>the claim</span>}>
        <div>the proof</div>
      </ContainerScroll>,
    );
    expect(getByText('the claim')).toBeDefined();
    expect(getByText('the proof')).toBeDefined();
  });

  it('omits the header slot entirely when none is given', () => {
    const { container } = render(<ContainerScroll>x</ContainerScroll>);
    const section = container.firstElementChild as HTMLElement;
    expect(section.tagName).toBe('SECTION');
    expect(section.children).toHaveLength(1);
  });

  it('rides the guarded scroll timeline: no-support and reduced motion settle upright', () => {
    const { container } = render(<ContainerScroll>x</ContainerScroll>);
    expect(container.querySelector('.cy-container-scroll-card')).not.toBeNull();
    const css = readFileSync('src/styles.css', 'utf8');
    const supportsBlock = css.slice(css.indexOf('@supports not (animation-timeline: view())'));
    expect(supportsBlock).toContain('.cy-container-scroll-card');
    const reducedBlocks = css.split('@media (prefers-reduced-motion: reduce)').slice(1).join('\n');
    expect(reducedBlocks).toContain('.cy-container-scroll-card');
  });
});
