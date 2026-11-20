import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Root } from './root';
import { Media } from './media';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
  { id: 'c', src: 'c.jpg', alt: 'Item C' },
];

describe('Media', () => {
  it('renders the active item alt', () => {
    render(
      <Root items={items} defaultOpen="b">
        <Media />
      </Root>,
    );
    expect(screen.getByAltText('Item B').getAttribute('src')).toBe('b.jpg');
  });

  it('preloads ±1 neighbors as hidden aria-hidden images', () => {
    render(
      <Root items={items} defaultOpen="b">
        <Media />
      </Root>,
    );
    const hiddenA = document.querySelector(
      'img[src="a.jpg"][aria-hidden="true"]',
    ) as HTMLImageElement;
    const hiddenC = document.querySelector(
      'img[src="c.jpg"][aria-hidden="true"]',
    ) as HTMLImageElement;
    expect(hiddenA).toBeTruthy();
    expect(hiddenC).toBeTruthy();
    expect(hiddenA.style.display).toBe('none');
  });

  it('shows renderError content and no broken img on error', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Media renderError={(item) => <span>Broken: {item.alt}</span>} />
      </Root>,
    );
    const img = screen.getByAltText('Item A');
    fireEvent.error(img);
    expect(screen.queryByAltText('Item A')).toBeNull();
    expect(screen.getByText('Broken: Item A')).toBeDefined();
  });

  it('video items get preload="metadata"', () => {
    const videoItems: ArgusItem[] = [{ id: 'v', src: 'v.mp4', alt: 'Video', kind: 'video' }];
    render(
      <Root items={videoItems} defaultOpen="v">
        <Media />
      </Root>,
    );
    const video = document.querySelector('video');
    expect(video?.getAttribute('preload')).toBe('metadata');
  });

  it('video errors get the same renderError + data-error parity as images', () => {
    const videoItems: ArgusItem[] = [{ id: 'v', src: 'v.mp4', alt: 'Video', kind: 'video' }];
    render(
      <Root items={videoItems} defaultOpen="v">
        <Media renderError={(item) => <span>Broken: {item.alt}</span>} />
      </Root>,
    );
    const video = document.querySelector('video') as HTMLVideoElement;
    fireEvent.error(video);
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByText('Broken: Video')).toBeDefined();
    expect(document.querySelector('[data-argus-media]')?.getAttribute('data-error')).toBe('');
  });

  it("unmounts skipped neighbors' preload imgs when navigation spams past them", () => {
    const many: ArgusItem[] = Array.from({ length: 6 }, (_, i) => ({
      id: String(i),
      src: `${i}.jpg`,
      alt: `Item ${i}`,
    }));
    const Wrapper = ({ open }: { open: string }) => (
      <Root items={many} open={open} onOpenChange={() => {}}>
        <Media />
      </Root>
    );
    const { rerender } = render(<Wrapper open="0" />);
    const srcsAt = () =>
      new Set(
        Array.from(document.querySelectorAll('img[aria-hidden="true"]')).map((img) =>
          img.getAttribute('src'),
        ),
      );
    const initial = srcsAt();
    expect(initial).toEqual(new Set(['1.jpg']));

    // Spam past several items — only the current neighbors' preloads should
    // remain mounted; the skipped-over ones are gone, not lingering.
    rerender(<Wrapper open="4" />);
    const after = srcsAt();
    expect(after).toEqual(new Set(['3.jpg', '5.jpg']));
    expect(after.has('0.jpg')).toBe(false);
    expect(after.has('1.jpg')).toBe(false);
    expect(after.has('2.jpg')).toBe(false);
  });
});
