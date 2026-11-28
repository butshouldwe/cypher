import { vi } from 'vitest';

export function installBrowserCallbacks() {
  const pending = new Set<() => void>();
  const unsupported = new Set<string>();
  const changedQueries = new Set<MediaQuery>();

  // jsdom has no layout engine. Deliver the initial observation for each
  // target using its jsdom geometry, not a manufactured layout change.
  function observer<Entry, Instance>(entry: (target: Element) => Entry) {
    return class {
      private readonly targets = new Set<Element>();
      private readonly queued = new Set<Element>();
      private readonly deliver = () => {
        const entries = this.takeEntries();
        if (entries.length) this.callback(entries, this as unknown as Instance);
      };

      constructor(private readonly callback: (entries: Entry[], observer: Instance) => void) {}

      observe(target: Element) {
        if (this.targets.has(target)) return;
        this.targets.add(target);
        this.queued.add(target);
        pending.add(this.deliver);
      }

      unobserve(target: Element) {
        this.targets.delete(target);
        this.queued.delete(target);
        if (this.queued.size === 0) pending.delete(this.deliver);
      }

      disconnect() {
        this.targets.clear();
        this.queued.clear();
        pending.delete(this.deliver);
      }

      protected takeEntries() {
        const entries = [...this.queued].map(entry);
        this.queued.clear();
        pending.delete(this.deliver);
        return entries;
      }
    };
  }

  vi.stubGlobal(
    'ResizeObserver',
    observer<ResizeObserverEntry, ResizeObserver>((target) => {
      const contentRect = target.getBoundingClientRect();
      const size = [{ inlineSize: contentRect.width, blockSize: contentRect.height }];
      return {
        target,
        contentRect,
        borderBoxSize: size,
        contentBoxSize: size,
        devicePixelContentBoxSize: size,
      };
    }),
  );

  class Intersection extends observer<IntersectionObserverEntry, IntersectionObserver>(
    (target) => ({
      target,
      time: performance.now(),
      boundingClientRect: target.getBoundingClientRect(),
      intersectionRect: new DOMRectReadOnly(),
      rootBounds: null,
      intersectionRatio: 0,
      isIntersecting: false,
    }),
  ) {
    readonly root: Element | Document | null;
    readonly rootMargin: string;
    readonly thresholds: readonly number[];

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      super(callback);
      this.root = options?.root ?? null;
      this.rootMargin = options?.rootMargin ?? '0px 0px 0px 0px';
      const threshold = options?.threshold ?? 0;
      this.thresholds = Array.isArray(threshold)
        ? [...threshold].sort((a, b) => a - b)
        : [threshold];
    }

    takeRecords(): IntersectionObserverEntry[] {
      return this.takeEntries();
    }
  }
  vi.stubGlobal('IntersectionObserver', Intersection);

  class MediaQuery extends EventTarget implements MediaQueryList {
    matches = false;
    private changeHandler: MediaQueryList['onchange'] = null;
    private readonly notify = (event: Event) =>
      this.changeHandler?.call(this, event as MediaQueryListEvent);
    private readonly deliver = () => {
      this.matches = true;
      changedQueries.add(this);
      this.dispatchEvent(
        Object.assign(new Event('change'), { matches: this.matches, media: this.media }),
      );
    };

    constructor(readonly media: string) {
      super();
    }

    get onchange() {
      return this.changeHandler;
    }

    set onchange(handler: MediaQueryList['onchange']) {
      if (this.changeHandler) this.removeEventListener('change', this.notify);
      this.changeHandler = handler;
      if (handler) this.addEventListener('change', this.notify);
    }

    addListener(handler: MediaQueryList['onchange']) {
      this.addEventListener('change', handler as EventListener | null);
    }

    removeListener(handler: MediaQueryList['onchange']) {
      this.removeEventListener('change', handler as EventListener | null);
    }

    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ) {
      super.addEventListener(type, listener, options);
      if (!listener) return;
      if (type !== 'change') unsupported.add(`matchMedia ${type}`);
      // A synthetic preference change exercises subscribers in a viewport
      // whose media queries would otherwise never change under jsdom.
      else if (!this.matches) pending.add(this.deliver);
    }
  }
  vi.stubGlobal('matchMedia', (query: string): MediaQueryList => new MediaQuery(query));

  return {
    get pending() {
      return pending.size > 0;
    },
    flush() {
      const batch = [...pending];
      for (const deliver of batch) {
        if (pending.delete(deliver)) deliver();
      }
    },
    assertSupported() {
      if (unsupported.size)
        throw new Error(`Cannot deliver browser callbacks: ${[...unsupported].join(', ')}`);
    },
    reset() {
      for (const query of changedQueries) query.matches = false;
      changedQueries.clear();
      pending.clear();
      unsupported.clear();
    },
  };
}
