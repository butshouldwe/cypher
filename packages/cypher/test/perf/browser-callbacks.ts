import { vi } from 'vitest';

function intersectionThresholds(threshold: IntersectionObserverInit['threshold'] = 0) {
  return Array.isArray(threshold) ? threshold.toSorted((a, b) => a - b) : [threshold];
}

export function installBrowserCallbacks() {
  const pending = new Set<() => void>();
  const unsupported = new Set<string>();
  const changedQueries = new Set<MediaQuery>();

  // jsdom has no layout engine. Deliver the initial observation for each
  // target using its jsdom geometry, not a manufactured layout change.
  abstract class Observations<Entry> {
    private readonly targets = new Set<Element>();
    private readonly queued = new Set<Element>();
    private readonly deliver = () => {
      const entries = this.takeEntries();
      if (entries.length) this.notify(entries);
    };

    protected abstract toEntry(target: Element): Entry;
    protected abstract notify(entries: Entry[]): void;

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
      const entries = [...this.queued].map((target) => this.toEntry(target));
      this.queued.clear();
      pending.delete(this.deliver);
      return entries;
    }
  }

  class Resize extends Observations<ResizeObserverEntry> implements ResizeObserver {
    constructor(private readonly callback: ResizeObserverCallback) {
      super();
    }

    protected override toEntry(target: Element) {
      const contentRect = target.getBoundingClientRect();
      const size = [{ inlineSize: contentRect.width, blockSize: contentRect.height }];
      return {
        target,
        contentRect,
        borderBoxSize: size,
        contentBoxSize: size,
        devicePixelContentBoxSize: size,
      };
    }

    protected override notify(entries: ResizeObserverEntry[]) {
      this.callback(entries, this);
    }
  }
  vi.stubGlobal('ResizeObserver', Resize);

  class Intersection
    extends Observations<IntersectionObserverEntry>
    implements IntersectionObserver
  {
    readonly root: Element | Document | null;
    readonly rootMargin: string;
    readonly scrollMargin: string;
    readonly thresholds: readonly number[];

    constructor(
      private readonly callback: IntersectionObserverCallback,
      options: IntersectionObserverInit = {},
    ) {
      super();
      this.root = options.root ?? null;
      this.rootMargin = options.rootMargin ?? '0px 0px 0px 0px';
      this.scrollMargin = options.scrollMargin ?? '0px 0px 0px 0px';
      this.thresholds = intersectionThresholds(options.threshold);
    }

    protected override toEntry(target: Element) {
      return {
        target,
        time: performance.now(),
        boundingClientRect: target.getBoundingClientRect(),
        intersectionRect: new DOMRectReadOnly(),
        rootBounds: null,
        intersectionRatio: 0,
        isIntersecting: false,
      };
    }

    protected override notify(entries: IntersectionObserverEntry[]) {
      this.callback(entries, this);
    }

    takeRecords(): IntersectionObserverEntry[] {
      return this.takeEntries();
    }
  }
  vi.stubGlobal('IntersectionObserver', Intersection);

  class MediaChange extends Event implements MediaQueryListEvent {
    constructor(
      readonly matches: boolean,
      readonly media: string,
    ) {
      super('change');
    }
  }

  class MediaQuery extends EventTarget implements MediaQueryList {
    matches = false;
    private changeHandler: MediaQueryList['onchange'] = null;
    private readonly legacy = new Map<NonNullable<MediaQueryList['onchange']>, EventListener>();
    private readonly notify = (event: Event) => {
      if (event instanceof MediaChange) this.changeHandler?.(event);
    };
    private readonly deliver = () => {
      this.matches = true;
      changedQueries.add(this);
      this.dispatchEvent(new MediaChange(this.matches, this.media));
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
      if (!handler || this.legacy.has(handler)) return;
      const listener = (event: Event) => {
        if (event instanceof MediaChange) handler.call(this, event);
      };
      this.legacy.set(handler, listener);
      this.addEventListener('change', listener);
    }

    removeListener(handler: MediaQueryList['onchange']) {
      if (!handler) return;
      const listener = this.legacy.get(handler);
      if (listener) this.removeEventListener('change', listener);
      this.legacy.delete(handler);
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
