import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Root } from './Root';
import { Media } from './Media';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A cat' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B cat' },
];

afterEach(() => vi.restoreAllMocks());

describe('Media', () => {
  it('renders the active image with required alt text', () => {
    const { container } = render(
      <Root items={items} defaultOpen>
        <Media />
      </Root>,
    );
    const img = container.querySelector('[data-argus-base-frame] img') as HTMLImageElement;
    expect(img.alt).toBe('A cat');
    expect(img.draggable).toBe(false);
    expect(img.getAttribute('decoding')).toBe('async');
  });

  it('preloads the ±1 image neighbor as a hidden img', () => {
    const { container } = render(
      <Root items={items} defaultOpen>
        <Media />
      </Root>,
    );
    // Active index 0 ("a"): only a next neighbor ("b") exists to preload.
    const preloads = container.querySelectorAll('[data-argus-base-preload]');
    expect(preloads).toHaveLength(1);
    expect(preloads[0]?.getAttribute('src')).toBe('b.jpg');
    expect(preloads[0]?.hasAttribute('hidden')).toBe(true);
  });

  it('shows the default error slot on failed load, replacing the broken element', () => {
    const { container } = render(
      <Root items={items} defaultOpen>
        <Media />
      </Root>,
    );
    const img = container.querySelector('[data-argus-base-frame] img') as HTMLImageElement;
    fireEvent.error(img);
    expect(container.querySelector('[data-argus-base-media]')?.getAttribute('data-error')).toBe('');
    expect(container.querySelector('[data-argus-base-media-error]')).not.toBeNull();
    expect(container.querySelector('[data-argus-base-frame] img')).toBeNull();
  });

  it('retries the same item after its srcSet or src changes', () => {
    const failed = [
      { id: 'a', kind: 'image', src: 'a.jpg', srcSet: 'a-1x.jpg 1x', alt: 'A cat' },
    ] satisfies ArgusBaseItem[];
    const { container, rerender } = render(
      <Root items={failed} defaultOpen>
        <Media />
      </Root>,
    );
    fireEvent.error(container.querySelector('[data-argus-base-frame] img') as HTMLImageElement);

    const correctedSrcSet: ArgusBaseItem[] = [{ ...failed[0]!, srcSet: 'a-2x.jpg 2x' }];
    rerender(
      <Root items={correctedSrcSet} defaultOpen>
        <Media />
      </Root>,
    );
    const retried = container.querySelector('[data-argus-base-frame] img') as HTMLImageElement;
    expect(retried.getAttribute('srcset')).toBe('a-2x.jpg 2x');
    fireEvent.error(retried);

    rerender(
      <Root items={[{ ...correctedSrcSet[0]!, src: 'fixed.jpg' }]} defaultOpen>
        <Media />
      </Root>,
    );
    expect(container.querySelector('[data-argus-base-frame] img')?.getAttribute('src')).toBe(
      'fixed.jpg',
    );
  });

  it('supports a custom renderError slot', () => {
    const { container, getByText } = render(
      <Root items={items} defaultOpen>
        <Media renderError={(item) => <p>Could not load {item.alt}</p>} />
      </Root>,
    );
    const img = container.querySelector('[data-argus-base-frame] img') as HTMLImageElement;
    fireEvent.error(img);
    expect(getByText('Could not load A cat')).not.toBeNull();
  });

  it('renders a minimal video element for video items', () => {
    const videoItems: ArgusBaseItem[] = [{ id: 'v', kind: 'video', src: 'v.mp4', alt: 'A clip' }];
    const { container } = render(
      <Root items={videoItems} defaultOpen>
        <Media />
      </Root>,
    );
    const video = container.querySelector('[data-argus-base-frame] video');
    expect(video).not.toBeNull();
    expect(video?.getAttribute('src')).toBe('v.mp4');
  });

  it('pauses an active video when the lightbox closes', () => {
    const videoItems: ArgusBaseItem[] = [{ id: 'v', kind: 'video', src: 'v.mp4', alt: 'A clip' }];
    const { container, rerender } = render(
      <Root items={videoItems} open>
        <Media />
      </Root>,
    );
    const video = container.querySelector('video') as HTMLVideoElement;
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => undefined);

    rerender(
      <Root items={videoItems} open={false}>
        <Media />
      </Root>,
    );

    expect(pause).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when there is no active item', () => {
    const { container } = render(
      <Root items={[]}>
        <Media />
      </Root>,
    );
    expect(container.querySelector('[data-argus-base-media]')).toBeNull();
  });
});
