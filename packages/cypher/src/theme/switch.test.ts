import { afterEach, describe, expect, it, vi } from 'vitest';
import { switchTheme } from './switch';

afterEach(() => {
  Reflect.deleteProperty(document, 'fonts');
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('switchTheme', () => {
  it('lets the latest request win when an older font load resolves last', async () => {
    const staleFonts = deferred<FontFace[]>();
    const latestFonts = deferred<FontFace[]>();
    let loadCount = 0;
    const load = vi.fn<(font: string) => Promise<FontFace[]>>(() => {
      loadCount += 1;
      return loadCount <= 2 ? staleFonts.promise : latestFonts.promise;
    });
    Object.defineProperty(document, 'fonts', { configurable: true, value: { load } });
    const root = document.createElement('div');

    const staleRequest = switchTheme('bubblegum', { root });
    const latestRequest = switchTheme('core', { root });
    latestFonts.resolve([]);
    await latestRequest;
    expect(root.dataset['theme']).toBe('core');

    staleFonts.resolve([]);
    await staleRequest;
    expect(root.dataset['theme']).toBe('core');
  });
});
