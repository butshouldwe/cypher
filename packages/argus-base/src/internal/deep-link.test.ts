import { describe, expect, it } from 'vitest';
import { readDeepLinkIndex, writeDeepLink } from './deep-link';

const itemIds = ['a', 'b'];

describe('readDeepLinkIndex', () => {
  it('returns -1 when param is undefined', () => {
    expect(readDeepLinkIndex(undefined, itemIds)).toBe(-1);
  });

  it('returns the matching item index when present', () => {
    window.history.replaceState(null, '', '/?media=b');
    expect(readDeepLinkIndex('media', itemIds)).toBe(1);
  });

  it('returns -1 when the id is not a known item', () => {
    window.history.replaceState(null, '', '/?media=zzz');
    expect(readDeepLinkIndex('media', itemIds)).toBe(-1);
  });

  it('returns -1 when the param is absent from the URL', () => {
    window.history.replaceState(null, '', '/');
    expect(readDeepLinkIndex('media', itemIds)).toBe(-1);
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

  it('replaces state rather than pushing a new history entry', () => {
    window.history.replaceState(null, '', '/');
    const before = window.history.length;
    writeDeepLink('media', 'a');
    expect(window.history.length).toBe(before);
  });
});
