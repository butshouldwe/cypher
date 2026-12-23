import { afterEach, describe, expect, it, vi } from 'vitest';
import { applySavedTheme } from '../entries/theme';

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset['theme'];
  Reflect.deleteProperty(document, 'fonts');
  Reflect.deleteProperty(document, 'startViewTransition');
});

function storage(saved: string | null) {
  const setItem = vi.fn<Storage['setItem']>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === 'reader' ? saved : null),
    setItem,
  });
  return setItem;
}

describe('applySavedTheme', () => {
  const fallback = { light: 'core', dark: 'cypher' } as const;

  it.each([null, 'retired', 'constructor'])('uses a fixed fallback for %s', (saved) => {
    const setItem = storage(saved);
    applySavedTheme({ storageKey: 'reader', fallback: 'teaching' });
    expect(document.documentElement.dataset['theme']).toBe('teaching');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('keeps the page theme when there is no valid choice or fallback', () => {
    storage('retired');
    document.documentElement.dataset['theme'] = 'architect';
    applySavedTheme({ storageKey: 'reader' });
    expect(document.documentElement.dataset['theme']).toBe('architect');
  });

  it.each([true, false])('uses the system preference without saving it (dark: %s)', (dark) => {
    const setItem = storage(null);
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-color-scheme: dark)' && dark,
    }));
    applySavedTheme({ storageKey: 'reader', fallback });
    expect(document.documentElement.dataset['theme']).toBe(dark ? 'cypher' : 'core');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('uses light without matchMedia', () => {
    storage(null);
    vi.stubGlobal('matchMedia', undefined);
    applySavedTheme({ storageKey: 'reader', fallback });
    expect(document.documentElement.dataset['theme']).toBe('core');
  });

  it('honors the fallback when storage is denied', () => {
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new DOMException('denied', 'SecurityError');
      },
    });
    applySavedTheme({ storageKey: 'reader', fallback: 'architect' });
    expect(document.documentElement.dataset['theme']).toBe('architect');
  });

  it('is safe on a server without a document', () => {
    storage('cypher');
    vi.stubGlobal('document', undefined);
    expect(() => applySavedTheme({ storageKey: 'reader', fallback })).not.toThrow();
  });

  it('applies the saved id synchronously without staging fonts, animating or persisting', () => {
    const setItem = storage('cypher');
    const load = vi.fn<FontFaceSet['load']>();
    const startViewTransition = vi.fn<() => { finished: Promise<void> }>(() => ({
      finished: Promise.resolve(),
    }));
    Object.assign(document, { fonts: { load }, startViewTransition });
    const root = document.createElement('main');
    applySavedTheme({ storageKey: 'reader', fallback: 'core', root });
    expect(root.dataset['theme']).toBe('cypher');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });
});
