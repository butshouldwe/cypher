import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GradientText } from './gradient-text';

describe('GradientText', () => {
  it('is one real copy of text with token-derived paint', () => {
    const { container } = render(<GradientText text="butshouldwe?" />);
    const span = container.firstElementChild as HTMLElement;
    expect(span.textContent).toBe('butshouldwe?');
    expect(span.className).toContain('bg-clip-text');
    expect(span.className).toContain('var(--cy-accent)');
    expect(container.querySelectorAll('span')).toHaveLength(1);
  });

  it('pan flow animates and pins centered under reduced motion', () => {
    const { container } = render(<GradientText text="x" flow="pan" speed={5} />);
    const span = container.firstElementChild as HTMLElement;
    expect(span.className).toContain('animate-[cy-shimmer');
    expect(span.className).toContain('motion-reduce:animate-none');
    expect(span.style.getPropertyValue('--gt-speed')).toBe('5s');
    const { container: still } = render(<GradientText text="x" flow="static" />);
    expect((still.firstElementChild as HTMLElement).className).not.toContain('animate-[cy-shimmer');
  });
});
