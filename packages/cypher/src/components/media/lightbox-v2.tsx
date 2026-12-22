import * as Argus from '@butshouldwe/argus';
import type { ArgusItem, FilmstripSide } from '@butshouldwe/argus';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useTextMetrics } from '@/text/use-text-metrics';
import { lightboxV2 } from './lightbox-v2.variants';

/** Argus's item contract, re-exported under the cypher name consumers use. */
export type LightboxV2Item = ArgusItem;

export interface LightboxV2Props {
  items: LightboxV2Item[];
  /** Controlled: the id of the open item, or null. Omit for uncontrolled. */
  open?: string | null | undefined;
  onOpenChange?: ((id: string | null) => void) | undefined;
  /** Default true — navigation wraps at the ends (Argus's own v3 default). */
  loop?: boolean | undefined;
  /** Deep link: ?<param>=<id> — read at mount (uncontrolled), kept in sync. */
  urlParam?: string | undefined;
  label?: string | undefined;
  /** Presentation-mode axis (ARGUS-PRD §4) — uncontrolled internal state
   *  seeded from this prop; toggled from inside the viewer chrome. */
  ambience?: 'gallery' | 'planetarium' | undefined;
  /** Which edge the filmstrip rail lives on. Not in the PRD's illustrative
   *  prop list, but the PRD explicitly asks for a filmstrip-side story (§10),
   *  and Argus.Filmstrip's own `side` is real, load-bearing surface — see
   *  the batch report for why this is exposed rather than hard-coded. */
  filmstripSide?: FilmstripSide | undefined;
  className?: string | undefined;
}

const CAPTION_MAX_LINES = 2;

/** SSR-safe ?param=<id> read (lightbox.tsx's readLightboxDeepLink, generalized). */
const readDeepLink = (param: string | undefined, items: LightboxV2Item[]): string | null => {
  if (!param || typeof window === 'undefined') return null;
  try {
    const id = new URLSearchParams(window.location.search).get(param);
    return id && items.some((item) => item.id === id) ? id : null;
  } catch {
    return null;
  }
};

/**
 * The caption row's text, Pretext-measured (PRD §3.3: "Pretext measurement
 * ... apply to Caption text"). The hook resolves typography from this live
 * element, so the caption slot's Tailwind classes remain the source of truth.
 */
function CaptionText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const metrics = useTextMetrics(ref, {
    text,
    maxLines: CAPTION_MAX_LINES,
  });

  return (
    <p
      ref={ref}
      data-argus-caption=""
      data-truncated={metrics.truncated ? '' : undefined}
      className={className}
      style={metrics.ready ? { maxHeight: metrics.clampHeight } : undefined}
    >
      {text}
    </p>
  );
}

/**
 * LightboxV2 — the styled skin over `@butshouldwe/argus` (ARGUS-PRD §3.3).
 * Flat component, no compound API: internally composes Argus's Root/Portal/
 * Viewer/Media/Previous/Next/Close/Filmstrip.
 *
 * Deliberately renders no `Argus.Trigger` — it keeps the existing Lightbox's
 * exact consumer contract (`items` + `open`/`onOpenChange` + `urlParam`), so
 * a future Gallery/Masonry integration is a drop-in swap. One real
 * consequence, documented in the batch report: Argus's Aperture (the FLIP/
 * View-Transition morph from a clicked thumbnail) is wired to
 * `Argus.Trigger`'s click handler, not to `open` transitions in general — a
 * fully controlled consumer like this one never drives it, so opening is a
 * plain settle-in, not a thumbnail morph, until Gallery integration lands.
 * @summary Presents media in the Argus-based lightbox with Cypher styling.
 */
export const LightboxV2 = ({
  items,
  open,
  onOpenChange,
  loop = true,
  urlParam,
  label = 'Media lightbox',
  ambience = 'planetarium',
  filmstripSide = 'bottom',
  className,
}: LightboxV2Props) => {
  const controlled = open !== undefined;
  const [internalId, setInternalId] = useState<string | null>(() =>
    controlled ? null : readDeepLink(urlParam, items),
  );
  const activeId = controlled ? open : internalId;

  const changeRef = useRef(onOpenChange);
  useLayoutEffect(() => {
    changeRef.current = onOpenChange;
  }, [onOpenChange]);

  const setActive = useCallback(
    (id: string | null) => {
      if (!controlled) setInternalId(id);
      changeRef.current?.(id);
    },
    [controlled],
  );

  // Deep link stays truthful: ?param=<id> while open, gone when closed.
  useEffect(() => {
    if (!urlParam || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (activeId) url.searchParams.set(urlParam, activeId);
      else url.searchParams.delete(urlParam);
      window.history.replaceState(window.history.state, '', url);
    } catch {
      // URL not writable (about:blank frames) — the lightbox still works
    }
  }, [activeId, urlParam]);

  // Uncontrolled internal state seeded by the prop (PRD §4) — the toggle
  // inside the chrome owns it from here on; a later `ambience` prop change
  // deliberately does not re-seed a live session.
  const [ambienceState, setAmbienceState] = useState(ambience);

  const index = items.findIndex((item) => item.id === activeId);
  const item = index >= 0 ? items[index] : null;

  const slots = lightboxV2({ ambience: ambienceState });
  const filmstripIsVertical = filmstripSide === 'left' || filmstripSide === 'right';

  if (items.length === 0) return null;

  const filmstrip =
    items.length > 1 ? (
      <Argus.Filmstrip
        side={filmstripSide}
        className={cn(slots.filmstrip(), filmstripIsVertical ? 'flex-col' : 'flex-row')}
        trackClassName={slots.filmstripTrack()}
        thumbClassName={slots.thumb()}
      />
    ) : null;

  return (
    <Argus.Root items={items} open={activeId} onOpenChange={setActive} loop={loop} label={label}>
      <Argus.Portal>
        <Argus.Viewer className={cn(slots.popup(), className)} backdropClassName={slots.backdrop()}>
          {item ? (
            <>
              <div className={slots.chrome()}>
                <span className={slots.counter()} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                </span>
                <div className={slots.controls()}>
                  <button
                    type="button"
                    aria-label="Switch lighting"
                    aria-pressed={ambienceState === 'gallery'}
                    className={slots.ambienceToggle()}
                    onClick={() =>
                      setAmbienceState((a) => (a === 'planetarium' ? 'gallery' : 'planetarium'))
                    }
                  >
                    <span aria-hidden="true">{ambienceState === 'planetarium' ? '☀' : '☾'}</span>
                  </button>
                  <Argus.Close className={slots.close()}>
                    <span aria-hidden="true">✕</span>
                  </Argus.Close>
                </div>
              </div>
              <div className={cn(slots.body(), filmstripIsVertical ? 'flex-row' : 'flex-col')}>
                {filmstripSide === 'top' || filmstripSide === 'left' ? filmstrip : null}
                <div
                  className={
                    filmstripIsVertical ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'contents'
                  }
                >
                  <div className={slots.stage()}>
                    <Argus.Previous className={slots.previous()}>
                      <span aria-hidden="true">←</span>
                    </Argus.Previous>
                    <Argus.Media
                      className={slots.media()}
                      renderError={(erroredItem) => (
                        <div
                          role="img"
                          aria-label={erroredItem.alt || 'media unavailable'}
                          className={slots.error()}
                        >
                          media unavailable
                        </div>
                      )}
                    />
                    <Argus.Next className={slots.next()}>
                      <span aria-hidden="true">→</span>
                    </Argus.Next>
                  </div>
                  <div className={slots.apparatus()}>
                    {typeof item.caption === 'string' ? (
                      <CaptionText text={item.caption} className={slots.captionText()} />
                    ) : item.caption ? (
                      <div data-argus-caption="" className={slots.captionText()}>
                        {item.caption}
                      </div>
                    ) : null}
                  </div>
                </div>
                {filmstripSide === 'bottom' || filmstripSide === 'right' ? filmstrip : null}
              </div>
            </>
          ) : null}
        </Argus.Viewer>
      </Argus.Portal>
    </Argus.Root>
  );
};

LightboxV2.displayName = 'LightboxV2';
