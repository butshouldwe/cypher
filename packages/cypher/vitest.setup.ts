/*
 * jsdom gaps the component layer relies on: ResizeObserver (visx
 * ParentSize, Base UI positioning). Observations never fire — charts
 * render their zero-width branch, which the tests account for.
 */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// jsdom also lacks matchMedia; motion-aware components read it directly.
globalThis.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof matchMedia;

// jsdom lacks Web Animations; Base UI ScrollArea queries running animations.
Element.prototype.getAnimations ??= () => [];

// jsdom lacks IntersectionObserver (Walkthrough scroll-spy reads it).
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
globalThis.IntersectionObserver ??=
  IntersectionObserverStub as unknown as typeof IntersectionObserver;

/*
 * Web Storage. Node >= 26 defines a native `localStorage` global whose value is
 * `undefined` unless the process was started with `--localstorage-file`, and it
 * shadows the storage jsdom installs. Components that persist state then crash
 * with "Cannot read properties of undefined (reading 'setItem')" even though
 * `environment: 'jsdom'` is configured.
 *
 * Host-runtime gap, not a product defect: CI pins Node 22, which has no such
 * global, so jsdom's own storage is used there. `??=` assigns whenever the
 * current value is null/undefined, so a real implementation is left alone and
 * only the empty Node 26 binding is filled.
 */
const createStorage = (): Storage => {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    key: (index: number) => [...entries.keys()][index] ?? null,
    getItem: (key: string) => entries.get(String(key)) ?? null,
    setItem: (key: string, value: string) => void entries.set(String(key), String(value)),
    removeItem: (key: string) => void entries.delete(String(key)),
    clear: () => entries.clear(),
  } as Storage;
};

globalThis.localStorage ??= createStorage();
globalThis.sessionStorage ??= createStorage();
