// TODO(token): allow 80px, 80px — fixture and contract values have no semantic token equivalent.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClockFace } from './clock-face';

describe('ClockFace', () => {
  it('is decorative and sizes to the size prop', () => {
    const { container } = render(<ClockFace size={80} />);
    const face = container.firstElementChild as HTMLElement;
    expect(face.getAttribute('aria-hidden')).toBe('true');
    expect(face.style.width).toBe('80px');
    expect(face.style.height).toBe('80px');
  });

  it('turns three hands on the live clock vars', () => {
    const { container } = render(<ClockFace />);
    const transforms = [...container.querySelectorAll('span[style*="rotate"]')].map(
      (el) => (el as HTMLElement).style.transform,
    );
    expect(transforms.some((t) => t.includes('var(--live-hours, 0)'))).toBe(true);
    expect(transforms.some((t) => t.includes('var(--live-minutes, 0)'))).toBe(true);
    expect(transforms.some((t) => t.includes('var(--live-seconds, 0)'))).toBe(true);
  });
});
