import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Gallery, type GalleryItem } from './gallery';

const items: GalleryItem[] = [
  { id: 'one', src: '/one.jpg', alt: 'Plate one', caption: 'Harbour at dusk', credit: 'Survey' },
  { id: 'two', src: '/two.jpg', alt: 'Plate two', caption: 'Kiln interior' },
  { id: 'three', src: '/three.jpg', alt: 'Plate three' },
];

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Gallery', () => {
  it('renders one tile button per item, in DOM order, marked for FLIP', () => {
    render(<Gallery items={items} />);
    const tiles = screen.getAllByRole('button', { name: /^Open / });
    expect(tiles.map((tile) => tile.getAttribute('data-media-id'))).toEqual([
      'one',
      'two',
      'three',
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a tile click opens the lightbox on exactly that plate', () => {
    render(<Gallery items={items} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Plate two' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('02 / 03');
    expect(screen.getByAltText('Plate two')).toBeDefined();
  });

  it('closing hands focus-land back to the wall (dialog gone, wall intact)', async () => {
    render(<Gallery items={items} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Plate one' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    // Exit transition resolves async (getAnimations) before unmount.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getAllByRole('button', { name: /^Open / }).length).toBe(3);
  });

  it('captions mode prints the apparatus on the wall', () => {
    render(<Gallery items={items} captions />);
    expect(screen.getByText('FIG. 01')).toBeDefined();
    expect(screen.getByText('Harbour at dusk')).toBeDefined();
    expect(screen.getByText(/Survey/)).toBeDefined();
  });

  it('bare mode keeps the wall quiet — no figcaptions', () => {
    const { container } = render(<Gallery items={items} />);
    expect(container.querySelector('figcaption')).toBeNull();
  });

  it('deep link: mounting with ?media=<id> opens the lightbox', () => {
    window.history.replaceState(null, '', '/?media=three');
    render(<Gallery items={items} urlParam="media" />);
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByAltText('Plate three')).toBeDefined();
  });

  it('opening a tile writes the deep link', () => {
    render(<Gallery items={items} urlParam="media" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Plate one' }));
    expect(window.location.search).toBe('?media=one');
  });

  it('grid layout swaps the masonry engine for a uniform grid', () => {
    const { container } = render(<Gallery items={items} layout="grid" columnWidth="10rem" />);
    expect(container.querySelector('[data-masonry-item]')).toBeNull();
    const grid = container.querySelector('.grid') as HTMLElement;
    expect(grid.style.gridTemplateColumns).toContain('10rem');
  });

  it('masonry is the default wall', () => {
    const { container } = render(<Gallery items={items} />);
    expect(container.querySelectorAll('[data-masonry-item]').length).toBe(3);
  });
});
