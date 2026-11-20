import { Fragment, useState, type CSSProperties } from 'react';
import { useArgusBaseContext } from '../internal/context';
import { useFilmstrip } from '../internal/use-filmstrip';
import {
  FILMSTRIP_DEFAULT_CELL_SIZE,
  FILMSTRIP_DEFAULT_GAP,
} from '../internal/filmstrip-constants';
import type { FilmstripSide } from '../types';

export interface FilmstripProps {
  /** Which edge of the Viewer this rail belongs to. Drives the scroll axis (top/bottom = the x
   * axis, left/right = the y axis) and the roving-keyboard-nav arrow mapping — not pure consumer
   * CSS, since both of those are physics, not paint (PRD §3.1). Defaults to `'bottom'`. */
  side?: FilmstripSide;
  /** Fixed square cell edge length, px. Defaults to 64. */
  cellSize?: number;
  /** Gap between adjacent cells, px. Defaults to 8. */
  gap?: number;
  className?: string;
  /** The scrollable rail itself — the native `overflow` container windowing/momentum/snap all
   * apply to. */
  trackClassName?: string;
  /** Each individual thumbnail cell button. */
  thumbClassName?: string;
  /** The scroll-by-a-page previous/next affordances that appear only once the rail actually
   * overflows its viewport — the non-gesture equivalent of the drag-to-scroll gesture (PRD §5). */
  pagingClassName?: string;
}

const ROOT_STYLE_BASE: CSSProperties = { position: 'relative' };

/**
 * The thumbnail nav rail. Renders only the items inside the current scroll window, plus — when the
 * active item is scrolled far outside it — a separate one-cell island for it, so the DOM stays
 * bounded regardless of viewport-to-active distance, not just past the PRD's 200-item normal case
 * (see `internal/filmstrip-math.ts`'s `computeWindow`). Native `overflow` scrolling (plus
 * `scroll-snap-type` declared here) still owns wheel/touch/keyboard-`scrollIntoView` physics for
 * free. `internal/filmstrip-engine.ts` adds exactly what the platform doesn't give for free:
 * mouse-drag momentum and a vertical-wheel-scrolls-a-horizontal-rail translation.
 */
export function Filmstrip({
  side = 'bottom',
  cellSize = FILMSTRIP_DEFAULT_CELL_SIZE,
  gap = FILMSTRIP_DEFAULT_GAP,
  className,
  trackClassName,
  thumbClassName,
  pagingClassName,
}: FilmstripProps) {
  const ctx = useArgusBaseContext('Filmstrip');
  const [erroredIds, setErroredIds] = useState<ReadonlySet<string>>(() => new Set());

  const {
    axis,
    setTrackEl,
    segments,
    leadingSpace,
    betweenSpace,
    trailingSpace,
    overflowing,
    canPagePrevious,
    canPageNext,
    registerThumb,
    handleThumbClick,
    handlePagePrevious,
    handlePageNext,
  } = useFilmstrip({
    itemCount: ctx.items.length,
    activeIndex: ctx.activeIndex,
    side,
    cellSize,
    gap,
    goTo: ctx.goTo,
    next: ctx.next,
    previous: ctx.previous,
  });

  if (ctx.items.length === 0) return null;

  const rootStyle: CSSProperties = {
    ...ROOT_STYLE_BASE,
    display: 'flex',
    flexDirection: axis === 'x' ? 'row' : 'column',
  };
  const trackStyle: CSSProperties = {
    display: 'flex',
    flexDirection: axis === 'x' ? 'row' : 'column',
    flex: '1 1 auto',
    overflowX: axis === 'x' ? 'auto' : 'hidden',
    overflowY: axis === 'x' ? 'hidden' : 'auto',
    touchAction: axis === 'x' ? 'pan-x' : 'pan-y',
    scrollSnapType: axis === 'x' ? 'x mandatory' : 'y mandatory',
    outline: 'none',
  };
  const spacerStyle = (size: number): CSSProperties =>
    axis === 'x'
      ? { width: size, height: 1, flexShrink: 0 }
      : { width: 1, height: size, flexShrink: 0 };
  const cellStyle: CSSProperties = {
    flexShrink: 0,
    width: cellSize,
    height: cellSize,
    scrollSnapAlign: 'start',
    position: 'relative',
    padding: 0,
    overflow: 'hidden',
  };
  const imgStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  };

  function renderThumb(index: number) {
    const item = ctx.items[index]!;
    const selected = index === ctx.activeIndex;
    const errored = erroredIds.has(item.id);
    const thumbSrc = item.thumb ?? item.src;
    return (
      <button
        key={item.id}
        ref={(el) => registerThumb(index, el)}
        type="button"
        className={thumbClassName}
        data-argus-base-filmstrip-thumb=""
        data-selected={selected ? '' : undefined}
        aria-current={selected ? 'true' : undefined}
        aria-label={item.alt}
        tabIndex={selected ? 0 : -1}
        style={cellStyle}
        onClick={() => handleThumbClick(index)}
      >
        {errored ? (
          <div data-argus-base-filmstrip-thumb-error="" style={imgStyle} />
        ) : (
          <img
            src={thumbSrc}
            alt=""
            draggable={false}
            decoding="async"
            style={imgStyle}
            onError={() => setErroredIds((current) => new Set(current).add(item.id))}
          />
        )}
      </button>
    );
  }

  return (
    <div className={className} data-argus-base-filmstrip="" data-side={side} style={rootStyle}>
      {overflowing ? (
        <button
          type="button"
          className={pagingClassName}
          data-argus-base-filmstrip-page=""
          data-direction="previous"
          aria-label="Previous thumbnails"
          disabled={!canPagePrevious}
          onClick={handlePagePrevious}
        />
      ) : null}
      {/* No native tag (address/details/fieldset/hgroup/optgroup) fits a scrollable thumbnail
        rail; `role="group"` is the correct APG-sanctioned label-carrying group role here. Roving-
        tabindex keyboard nav (Home/End/forward/backward) is wired in use-filmstrip.ts as a real
        `addEventListener('keydown', …)` on this track node, not a React prop — see that hook's
        doc comment for why a prop-based handler here would double-fire against Viewer's own
        dialog-level arrow-key listener. */}
      <div
        ref={setTrackEl}
        className={trackClassName}
        data-argus-base-filmstrip-track=""
        // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        aria-label="Thumbnails"
        style={trackStyle}
      >
        <div aria-hidden="true" style={spacerStyle(leadingSpace)} />
        {segments.map((segment, segmentOffset) => (
          <Fragment key={segment.startIndex}>
            {segmentOffset > 0 ? (
              <div aria-hidden="true" style={spacerStyle(betweenSpace)} />
            ) : null}
            {Array.from({ length: segment.endIndex - segment.startIndex }, (_, offset) =>
              renderThumb(segment.startIndex + offset),
            )}
          </Fragment>
        ))}
        <div aria-hidden="true" style={spacerStyle(trailingSpace)} />
      </div>
      {overflowing ? (
        <button
          type="button"
          className={pagingClassName}
          data-argus-base-filmstrip-page=""
          data-direction="next"
          aria-label="Next thumbnails"
          disabled={!canPageNext}
          onClick={handlePageNext}
        />
      ) : null}
    </div>
  );
}
