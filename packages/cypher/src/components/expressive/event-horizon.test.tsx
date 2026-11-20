import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EventHorizon } from './event-horizon';

describe('EventHorizon', () => {
  // jsdom has no WebGL: the piece must degrade to its static gradient.
  it('renders the static fallback when WebGL is unavailable', () => {
    const { container } = render(<EventHorizon />);
    expect(document.querySelector('canvas')).toBeNull();
    const fallback = container.querySelector('[style*="radial-gradient"]');
    expect(fallback).not.toBeNull();
  });

  it('is decorative by default and labelable for hero use', () => {
    const { container, rerender } = render(<EventHorizon />);
    expect((container.firstChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
    rerender(<EventHorizon label="A black hole bends the light around it" />);
    expect(
      screen.getByRole('img', { name: 'A black hole bends the light around it' }),
    ).toBeDefined();
  });
});
