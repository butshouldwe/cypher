import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandMark, brandMarks } from './brand-marks';

describe('brandMarks', () => {
  it('offers exactly ten distinct candidates, each with a thesis', () => {
    expect(brandMarks).toHaveLength(10);
    expect(new Set(brandMarks.map((mark) => mark.id)).size).toBe(10);
    for (const mark of brandMarks) {
      expect(mark.thesis.length).toBeGreaterThan(12);
    }
  });

  it('every mark renders only token paints (ink + accent, no literals)', () => {
    for (const mark of brandMarks) {
      const { container, unmount } = render(
        <BrandMark variant={mark.id} label={`${mark.name} mark`} />,
      );
      const painted = [...container.querySelectorAll('[fill], [stroke]')];
      expect(painted.length).toBeGreaterThan(0);
      for (const el of painted) {
        for (const attr of ['fill', 'stroke'] as const) {
          const value = el.getAttribute(attr);
          if (value && value !== 'none') {
            expect(value).toMatch(/^var\(--cy-(ink|accent)\)$/);
          }
        }
      }
      unmount();
    }
  });

  it('is decorative by default, labelable, and falls back on unknown ids', () => {
    const { container, rerender } = render(<BrandMark variant="ring-of-voices" />);
    expect((container.firstChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
    rerender(<BrandMark variant="ring-of-voices" label="Ring of Voices mark" />);
    expect(screen.getByRole('img', { name: 'Ring of Voices mark' })).toBeDefined();
    rerender(<BrandMark variant="does-not-exist" label="fallback" />);
    expect(screen.getByRole('img', { name: 'fallback' })).toBeDefined();
  });
});
