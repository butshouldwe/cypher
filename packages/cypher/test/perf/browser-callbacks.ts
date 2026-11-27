import { vi } from 'vitest';

export function installBrowserCallbacks() {
  const pending = new Set<() => void>();
  const unsupported = new Set<string>();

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

  function refuse(api: string): never {
    unsupported.add(api);
    throw new Error(`Cannot deliver browser callbacks: ${api}`);
  }

  // Missing callback sources must not degrade into another no-op shim.
  // MutationObserver, DOM events and fake timers use their own delivery paths.
  for (const api of [
    'PerformanceObserver',
    'ReportingObserver',
    'MessageChannel',
    'Worker',
    'SharedWorker',
    'BroadcastChannel',
    'WebSocket',
    'EventSource',
    'XMLHttpRequest',
  ]) {
    vi.stubGlobal(
      api,
      class {
        constructor() {
          refuse(api);
        }
      },
    );
  }
  vi.stubGlobal('fetch', () => refuse('fetch'));
  vi.stubGlobal('requestIdleCallback', () => refuse('requestIdleCallback'));
  const restoreAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => refuse('Element.animate'),
  });

  function guardEvents(target: Window | Document, name: string, supported: readonly string[]) {
    const listen = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation((type, listener, options) => {
      if (listener && !supported.includes(type))
        unsupported.add(`${name}.addEventListener(${type})`);
      listen(type, listener, options);
    });
    // Direct event-handler properties can bypass addEventListener.
    for (let owner: object | null = target; owner; owner = Reflect.getPrototypeOf(owner)) {
      for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(owner))) {
        if (
          !key.startsWith('on') ||
          supported.includes(key.slice(2)) ||
          !descriptor.set ||
          !descriptor.configurable
        )
          continue;
        const set = descriptor.set;
        vi.spyOn(owner, key as never, 'set').mockImplementation(function (
          this: unknown,
          handler: unknown,
        ) {
          if (this === target && typeof handler === 'function') unsupported.add(`${name}.${key}`);
          set.call(this, handler);
        });
      }
    }
  }
  // DOM input events can be dispatched by the scenarios. Allow the inputs
  // used by React and the dialog, not lifecycle events such as online/storage.
  guardEvents(window, 'window', ['keydown', 'scroll', 'resize']);
  guardEvents(document, 'document', [
    'selectionchange',
    'keydown',
    'compositionstart',
    'compositionend',
    'click',
    'pointerdown',
    'pointerup',
    'pointercancel',
    'mousedown',
    'mouseup',
    'touchstart',
    'touchmove',
    'touchend',
  ]);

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
    restore() {
      if (restoreAnimate) Object.defineProperty(Element.prototype, 'animate', restoreAnimate);
      else Reflect.deleteProperty(Element.prototype, 'animate');
    },
  };
}
