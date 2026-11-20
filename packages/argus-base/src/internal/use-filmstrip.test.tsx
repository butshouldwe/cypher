import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFilmstrip } from './use-filmstrip';

function buildTrack(viewport: () => number) {
  const track = document.createElement('div');
  track.style.direction = 'ltr';
  Object.defineProperty(track, 'clientWidth', { configurable: true, get: viewport });
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 14_400 });
  const scrollTo = vi.fn<(options: ScrollToOptions) => void>((options) => {
    track.scrollLeft = Number(options.left);
  });
  track.scrollTo = scrollTo as unknown as typeof track.scrollTo;
  document.body.appendChild(track);
  return track;
}

function renderFilmstrip(activeIndex = 50) {
  const goTo = vi.fn<(index: number) => void>();
  const next = vi.fn<() => void>();
  const previous = vi.fn<() => void>();
  return renderHook(() =>
    useFilmstrip({
      itemCount: 200,
      activeIndex,
      side: 'bottom',
      cellSize: 64,
      gap: 8,
      goTo,
      next,
      previous,
    }),
  );
}

afterEach(() => {
  document.querySelectorAll('[data-filmstrip-hook-test]').forEach((node) => node.remove());
  vi.restoreAllMocks();
});

describe('useFilmstrip alignment lifecycle', () => {
  it('retries active-item alignment when viewport measurement becomes available on resize', async () => {
    let viewport = 0;
    const track = buildTrack(() => viewport);
    track.setAttribute('data-filmstrip-hook-test', '');
    const { result } = renderFilmstrip();

    act(() => result.current.setTrackEl(track));
    expect(track.scrollLeft).toBe(0);

    viewport = 300;
    act(() => window.dispatchEvent(new Event('resize')));

    await waitFor(() => expect(track.scrollLeft).toBe(3372));
  });

  it('retries active-item alignment when a replacement track engine becomes ready', async () => {
    const firstTrack = buildTrack(() => 300);
    firstTrack.setAttribute('data-filmstrip-hook-test', '');
    const { result } = renderFilmstrip();

    act(() => result.current.setTrackEl(firstTrack));
    await waitFor(() => expect(firstTrack.scrollLeft).toBe(3372));
    act(() => result.current.setTrackEl(null));

    const replacementTrack = buildTrack(() => 300);
    replacementTrack.setAttribute('data-filmstrip-hook-test', '');
    act(() => result.current.setTrackEl(replacementTrack));

    await waitFor(() => expect(replacementTrack.scrollLeft).toBe(3372));
  });
});
