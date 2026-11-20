import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GradientField } from './gradient-field';

describe('GradientField', () => {
  it('is decorative and never intercepts input', () => {
    const { container } = render(<GradientField />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.className).toContain('pointer-events-none');
  });

  it('paints accent-derived pools that survive reduced motion (static fallback)', () => {
    const { container } = render(<GradientField />);
    const layers = Array.from((container.firstElementChild as HTMLElement).children);
    expect(layers.length).toBe(2);
    for (const layer of layers) {
      // prefers-reduced-motion stops the drift but keeps the paint
      expect((layer as HTMLElement).className).toContain('motion-reduce:animate-none');
      expect((layer as HTMLElement).style.backgroundImage).toContain('var(--cy-accent');
    }
  });

  it('exposes intensity as opacity steps and speed as a CSS var', () => {
    const { container: whisper } = render(<GradientField intensity="whisper" speed={30} />);
    const root = whisper.firstElementChild as HTMLElement;
    expect(root.className).toContain('opacity-25');
    expect(root.style.getPropertyValue('--gf-speed')).toBe('30s');
  });
});
