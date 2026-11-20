// TODO(token): allow #1c429f — fixture and contract values have no semantic token equivalent.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaletteFromImage } from './palette-from-image';

const SRC = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="18"><rect width="32" height="18" fill="#1c429f"/></svg>',
)}`;

// jsdom has no 2d canvas context, so the img-color source can never sample
// here — these tests pin the graceful path: render intact, fall back to the
// theme surface, never crash.
describe('PaletteFromImage', () => {
  it('renders the figure, the real image, and the five named swatches', () => {
    render(<PaletteFromImage src={SRC} alt="Blue test card" />);
    expect(screen.getByRole('figure')).toBeDefined();
    expect(screen.getByRole('img', { name: 'Blue test card' })).toBeDefined();
    for (const name of ['dominant', 'accent', 'dark', 'light', 'avg']) {
      expect(screen.getByText(name)).toBeDefined();
    }
  });

  it('swatches ride the live vars with the pressed surface as fallback', () => {
    const { container } = render(<PaletteFromImage src={SRC} alt="Blue test card" />);
    const swatches = container.querySelectorAll<HTMLElement>('.h-8');
    expect(swatches).toHaveLength(5);
    expect(swatches[0]!.style.backgroundColor).toContain(
      'var(--live-img, var(--cy-surface-pressed))',
    );
  });

  it('shows the caption only when given', () => {
    const { rerender } = render(
      <PaletteFromImage src={SRC} alt="Blue test card" caption="Sampled live." />,
    );
    expect(screen.getByText('Sampled live.')).toBeDefined();
    rerender(<PaletteFromImage src={SRC} alt="Blue test card" />);
    expect(screen.queryByText('Sampled live.')).toBeNull();
    expect(document.querySelector('figcaption')).toBeNull();
  });
});
