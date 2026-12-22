import {
  Children,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { carousel, type CarouselVariants } from './carousel.variants';

export interface CarouselProps extends ComponentPropsWithoutRef<'div'>, CarouselVariants {
  /** Advance automatically every n ms (adds a pause control; pauses on hover/focus/reduced motion). */
  autoplay?: number;
  label?: string;
  /** Slides visible at once; fractional values peek the next slide (1.15). */
  slidesPerView?: number;
  /** Wrap from the last slide back to the first on next/autoplay. */
  loop?: boolean;
  /** Mount slide content only within ±1 of the active slide. */
  lazy?: boolean;
  /** Starting slide. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Progress apparatus: dots, etched ticks, or a plate-number counter. */
  progress?: 'dots' | 'ticks' | 'counter' | 'none';
  /** Make the active slide URL-addressable: ?<param>=<1-based index>. */
  urlParam?: string;
  /** CSS scroll-driven slide treatment (scale/fade toward the edges). */
  parallax?: boolean;
  /** Ambient Ken-Burns drift on slide imagery; pair with autoplay. */
  kenBurns?: boolean;
}

const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** scrollTo with jsdom fallback + reduced-motion-aware behavior. */
const scrollTrackTo = (track: HTMLElement, left: number, instant = false) => {
  const behavior: ScrollBehavior = instant || reducedMotion() ? 'auto' : 'smooth';
  if (typeof track.scrollTo === 'function') track.scrollTo({ left, behavior });
  else track.scrollLeft = left;
};

const isTrackRTL = (track: HTMLElement) => getComputedStyle(track).direction === 'rtl';

const maxScrollLeft = (track: HTMLElement) => Math.max(0, track.scrollWidth - track.clientWidth);

type RTLScrollMode = 'default' | 'negative' | 'reverse';

const rtlScrollModeCache = new WeakMap<HTMLElement, RTLScrollMode>();

/** Detect an RTL element's native coordinate model without changing its position. */
const detectRTLScrollMode = (track: HTMLElement): RTLScrollMode => {
  if (!isTrackRTL(track) || maxScrollLeft(track) === 0) return 'default';
  const cached = rtlScrollModeCache.get(track);
  if (cached) return cached;

  const initial = track.scrollLeft;
  let mode: RTLScrollMode;
  try {
    track.scrollLeft = 1;
    mode = initial > 0 ? 'reverse' : track.scrollLeft === 0 ? 'negative' : 'default';
  } finally {
    track.scrollLeft = initial;
  }
  rtlScrollModeCache.set(track, mode);
  return mode;
};

/** Convert a native scrollLeft value into a left-origin logical offset. */
const fromNative = (track: HTMLElement, native: number) => {
  if (!isTrackRTL(track)) return native;
  const mode = detectRTLScrollMode(track);
  if (mode === 'default') return maxScrollLeft(track) - native;
  if (mode === 'negative') return -native;
  return native;
};

/** Convert a left-origin logical offset into the track's native scrollLeft model. */
const toNative = (track: HTMLElement, logical: number) => {
  if (!isTrackRTL(track)) return logical;
  const mode = detectRTLScrollMode(track);
  if (mode === 'default') return maxScrollLeft(track) - logical;
  if (mode === 'negative') return -logical;
  return logical;
};

/**
 * Convert native scrollLeft into a left-origin physical content offset.
 * All carousel physics use this coordinate system regardless of native RTL mode.
 */
const physicalScrollLeft = (track: HTMLElement) => fromNative(track, track.scrollLeft);

/** Convert a left-origin physical offset to the browser's native scrollLeft. */
const nativeScrollLeft = (track: HTMLElement, physical: number) => toNative(track, physical);

/** Read the 1-based slide index from the URL, if addressable and present. */
const readUrlIndex = (param: string | undefined, count: number): number | undefined => {
  if (!param || typeof window === 'undefined') return undefined;
  try {
    const raw = new URLSearchParams(window.location.search).get(param);
    if (!raw) return undefined;
    const index = Number.parseInt(raw, 10) - 1;
    return Number.isInteger(index) && index >= 0 && index < count ? index : undefined;
  } catch {
    return undefined;
  }
};

/*
 * Carousel v2 — the Embla inversion: native CSS scroll-snap IS the engine
 * (wheel/touch/RTL/keyboard ride platform physics), JS adds what the
 * platform lacks — mouse-drag momentum with rubber-band ends, snap↔free
 * modes, URL-addressable slides, APG-shaped autoplay — and the clothes are
 * the point: progress as themed apparatus (dots / etched ticks / plate
 * counter), opt-in scroll-driven parallax and Ken-Burns ambience in CSS.
 */
/** @summary Browses a sequence of items with native scroll snapping. */
export const Carousel = forwardRef<HTMLDivElement, CarouselProps>(
  (
    {
      autoplay,
      label = 'Carousel',
      align,
      mode,
      slidesPerView = 1,
      loop = false,
      lazy = false,
      defaultIndex = 0,
      onIndexChange,
      progress = 'dots',
      urlParam,
      parallax = false,
      kenBurns = false,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const slots = carousel({ align, mode });
    const trackRef = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(defaultIndex);
    const [playing, setPlaying] = useState(Boolean(autoplay));
    const indexRef = useRef(index);
    const changeRef = useRef(onIndexChange);
    changeRef.current = onIndexChange;
    const urlParamRef = useRef(urlParam);
    urlParamRef.current = urlParam;
    const count = Children.count(children);
    // Progress dots track pages, not raw slides: with slidesPerView>1 the last
    // slidesPerView-1 slides share the clamped end position, so one-dot-per-slide
    // would render dead dots. Pages = reachable leading positions.
    const pages = Math.max(1, count - Math.ceil(slidesPerView) + 1);
    const alignRef = useRef(align ?? 'center');
    alignRef.current = align ?? 'center';

    /** Physical, left-origin scroll targets honoring the logical snap alignment. */
    const slideTargets = useCallback((track: HTMLElement) => {
      const viewport = track.clientWidth;
      const rtl = isTrackRTL(track);
      const max = maxScrollLeft(track);
      const current = physicalScrollLeft(track);
      const trackRect = track.getBoundingClientRect();
      return Array.from(track.children).map((child) => {
        const slide = child as HTMLElement;
        const slideRect = slide.getBoundingClientRect();
        const alignment = alignRef.current;
        const offset =
          alignment === 'center'
            ? (viewport - slide.offsetWidth) / 2
            : alignment === (rtl ? 'end' : 'start')
              ? 0
              : viewport - slide.offsetWidth;
        const slideLeft = current + slideRect.left - trackRect.left;
        return Math.max(0, Math.min(max, slideLeft - offset));
      });
    }, []);

    const nearestIndex = useCallback(
      (track: HTMLElement) => {
        const targets = slideTargets(track);
        let best = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        targets.forEach((target, i) => {
          const distance = Math.abs(physicalScrollLeft(track) - target);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = i;
          }
        });
        return best;
      },
      [slideTargets],
    );

    const setActive = useCallback((next: number) => {
      if (indexRef.current === next) return;
      indexRef.current = next;
      setIndex(next);
      changeRef.current?.(next);
      const param = urlParamRef.current;
      if (param && typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set(param, String(next + 1));
          window.history.replaceState(window.history.state, '', url);
        } catch {
          // URL not writable (about:blank frames) — the carousel still works
        }
      }
    }, []);

    const goTo = useCallback(
      (next: number, instant = false) => {
        const track = trackRef.current;
        if (!track || count === 0) return;
        const wrapped = loop ? (next + count) % count : Math.max(0, Math.min(count - 1, next));
        const target = slideTargets(track)[wrapped] ?? 0;
        scrollTrackTo(track, nativeScrollLeft(track, target), instant);
        setActive(wrapped);
      },
      [count, loop, setActive, slideTargets],
    );

    // Active index follows real scroll position (wheel, touch, drag, snap).
    useEffect(() => {
      const track = trackRef.current;
      if (!track) return;
      detectRTLScrollMode(track);
      let frame = 0;
      const onScroll = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => setActive(nearestIndex(track)));
      };
      track.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        cancelAnimationFrame(frame);
        track.removeEventListener('scroll', onScroll);
      };
    }, [nearestIndex, setActive]);

    useEffect(() => {
      const fromUrl = readUrlIndex(urlParamRef.current, count);
      const start = fromUrl ?? defaultIndex;
      if (start > 0) goTo(start, true);
      // mount only — defaultIndex/urlParam are starting points, not controlled props
      // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Autoplay: APG-shaped — pauses on hover, on focus within, in hidden
    // tabs, under reduced motion, and via the visible pause control.
    useEffect(() => {
      if (!autoplay || !playing || count < 2 || reducedMotion()) return;
      const engaged = (track: HTMLElement) => {
        try {
          return (
            track.matches(':hover') ||
            Boolean(track.closest('[data-carousel]')?.matches(':focus-within'))
          );
        } catch {
          return false; // engines without these pseudo-classes in matches()
        }
      };
      const timer = setInterval(() => {
        const track = trackRef.current;
        if (!track) return;
        if (engaged(track)) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        goTo((indexRef.current + 1) % count);
      }, autoplay);
      return () => clearInterval(timer);
    }, [autoplay, count, goTo, playing]);

    // ——— mouse drag with momentum + rubber-band ends ———
    const dragRef = useRef<{
      startX: number;
      startOffset: number;
      samples: { x: number; t: number }[];
    } | null>(null);

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      const track = trackRef.current;
      if (!track) return;
      dragRef.current = {
        startX: event.clientX,
        startOffset: physicalScrollLeft(track),
        samples: [{ x: event.clientX, t: performance.now() }],
      };
      track.dataset['dragging'] = 'true';
      track.style.transition = '';
      track.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      const track = trackRef.current;
      if (!drag || !track) return;
      const desired = drag.startOffset - (event.clientX - drag.startX);
      const max = maxScrollLeft(track);
      track.scrollLeft = nativeScrollLeft(track, Math.max(0, Math.min(max, desired)));
      // rubber-band: past either end the track itself gives, with resistance
      const overshoot = desired < 0 ? -desired : desired > max ? -(desired - max) : 0;
      track.style.transform =
        overshoot === 0
          ? ''
          : `translateX(${Math.sign(overshoot) * Math.min(Math.abs(overshoot) * 0.35, 72)}px)`;
      drag.samples.push({ x: event.clientX, t: performance.now() });
      if (drag.samples.length > 6) drag.samples.shift();
    };

    const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      const track = trackRef.current;
      dragRef.current = null;
      if (!drag || !track) return;
      delete track.dataset['dragging'];
      track.releasePointerCapture?.(event.pointerId);
      // the rubber band lets go
      if (track.style.transform) {
        track.style.transition =
          'transform var(--cy-dur-base, 220ms) var(--cy-ease-settle, ease-out)';
        track.style.transform = '';
      }
      // momentum: project the release velocity ~160ms forward, then snap
      const first = drag.samples[0];
      const last = drag.samples[drag.samples.length - 1];
      if (!first || !last) return;
      const dt = Math.max(1, last.t - first.t);
      const velocity = (last.x - first.x) / dt; // px/ms, drag direction
      const max = maxScrollLeft(track);
      const projected = Math.max(0, Math.min(max, physicalScrollLeft(track) - velocity * 160));
      if (mode === 'free') {
        scrollTrackTo(track, nativeScrollLeft(track, projected));
        setActive(nearestIndex(track));
        return;
      }
      const targets = slideTargets(track);
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      targets.forEach((target, i) => {
        const distance = Math.abs(projected - target);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      goTo(best);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented || event.target !== event.currentTarget) return;
      const keys: Record<string, () => void> = {
        ArrowLeft: () => goTo(indexRef.current - 1),
        ArrowRight: () => goTo(indexRef.current + 1),
        Home: () => goTo(0),
        End: () => goTo(count - 1),
      };
      const action = keys[event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    };

    const vars = { '--carousel-spv': slidesPerView } as CSSProperties;

    return (
      <div
        ref={ref}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        data-carousel=""
        data-parallax={parallax || undefined}
        data-kenburns={kenBurns || undefined}
        className={cn(slots.root(), className)}
        style={{ ...vars, ...style }}
        {...props}
      >
        <div
          ref={trackRef}
          tabIndex={0}
          aria-live={autoplay && playing ? 'off' : 'polite'}
          className={slots.track()}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {Children.map(children, (child, slideIndex) => (
            <div
              className={slots.slide()}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slideIndex + 1} of ${count}`}
            >
              {!lazy || Math.abs(slideIndex - index) <= 1 ? child : null}
            </div>
          ))}
        </div>
        <div className={slots.controls()}>
          <button
            type="button"
            aria-label="Previous slide"
            disabled={!loop && index === 0}
            className={slots.arrow()}
            onClick={() => goTo(index - 1)}
          >
            ←
          </button>
          {progress !== 'none' ? (
            <div className={slots.dots()}>
              {progress === 'counter' ? (
                <span className={slots.counter()} aria-live="polite">
                  {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                </span>
              ) : (
                Array.from({ length: pages }).map((_, dotIndex) => (
                  <button
                    key={dotIndex}
                    type="button"
                    aria-label={`Go to slide ${dotIndex + 1}`}
                    aria-current={dotIndex === Math.min(index, pages - 1)}
                    className={progress === 'ticks' ? slots.tick() : slots.dot()}
                    onClick={() => goTo(dotIndex)}
                  />
                ))
              )}
              {autoplay ? (
                <button
                  type="button"
                  aria-label={playing ? 'Pause auto-advance' : 'Play auto-advance'}
                  className={slots.playPause()}
                  onClick={() => setPlaying((value) => !value)}
                >
                  {playing ? '⏸' : '⏵'}
                </button>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            aria-label="Next slide"
            disabled={!loop && index >= count - 1}
            className={slots.arrow()}
            onClick={() => goTo(index + 1)}
          >
            →
          </button>
        </div>
      </div>
    );
  },
);

Carousel.displayName = 'Carousel';
