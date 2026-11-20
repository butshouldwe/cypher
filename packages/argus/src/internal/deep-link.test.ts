import { describe, expect, it } from 'vitest';
import { readDeepLink, writeDeepLink } from './deep-link';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'A' },
  { id: 'b', src: 'b.jpg', alt: 'B' },
];

describe('readDeepLink', () => {
  it('returns null when param is undefined', () => {
    expect(readDeepLink(undefined, items)).toBeNull();
  });

  it('returns the id when present in items', () => {
    window.history.replaceState(null, '', '/?media=b');
    expect(readDeepLink('media', items)).toBe('b');
  });

  it('returns null when the id is not a known item', () => {
    window.history.replaceState(null, '', '/?media=zzz');
    expect(readDeepLink('media', items)).toBeNull();
  });
});

describe('writeDeepLink', () => {
  it('sets the param when id is present', () => {
    window.history.replaceState(null, '', '/');
    writeDeepLink('media', 'a');
    expect(new URLSearchParams(window.location.search).get('media')).toBe('a');
  });

  it('removes the param when id is null', () => {
    window.history.replaceState(null, '', '/?media=a');
    writeDeepLink('media', null);
    expect(new URLSearchParams(window.location.search).get('media')).toBeNull();
  });

  it('is a no-op when param is undefined', () => {
    window.history.replaceState(null, '', '/');
    writeDeepLink(undefined, 'a');
    expect(window.location.search).toBe('');
  });
});
