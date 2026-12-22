import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { mediaFrame } from './media-frame.variants';

export interface MediaFrameProps extends ComponentPropsWithoutRef<'figure'> {
  /** Locked aspect (number like 16/9, or CSS string '3 / 2'). Zero CLS. */
  aspect?: number | string;
  /** Image (default) or video source. Omit and pass children for anything else. */
  src?: string;
  alt?: string;
  /** Treat src as a video. */
  video?: boolean;
  poster?: string;
  /**
   * Ambient video: autoplay·loop·muted, no controls. Sound can never
   * autoplay — muted is forced. Reduced motion swaps the ambience for the
   * poster still (or a controls-on video when no poster exists).
   */
  ambient?: boolean;
  /** Plate number for the apparatus: 3 → "FIG. 03". Strings pass through. */
  fig?: number | string;
  /** Caption title (the apparatus midline). */
  caption?: ReactNode;
  /** Credit line — first-class, not an afterthought. Colophon-grade. */
  credit?: ReactNode;
  /** Arbitrary media children (used when src is omitted). */
  children?: ReactNode;
}

const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const figLabel = (fig: number | string) =>
  typeof fig === 'number' ? `FIG. ${String(fig).padStart(2, '0')}` : fig;

/*
 * MediaFrame — the shared primitive of the media suite: an aspect-locked
 * box (reserves its space before a byte arrives), media treated as
 * evidence (plate number + caption + credit apparatus), loading shimmer in
 * the theme's own material, honest broken state. Everything else in the
 * suite (Carousel, Lightbox, Gallery) composes this.
 */
/** @summary Reserves an aspect ratio for media before it loads. */
export const MediaFrame = forwardRef<HTMLElement, MediaFrameProps>(
  (
    {
      aspect = '3 / 2',
      src,
      alt = '',
      video = false,
      poster,
      ambient = false,
      fig,
      caption,
      credit,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const slots = mediaFrame();
    const [state, setState] = useState<'loading' | 'ready' | 'broken'>(src ? 'loading' : 'ready');

    const stillAmbience = ambient && reducedMotion();

    const media = !src ? (
      children
    ) : video ? (
      stillAmbience && poster ? (
        <img
          className={slots.media()}
          src={poster}
          alt={alt}
          onLoad={() => setState('ready')}
          onError={() => setState('broken')}
        />
      ) : (
        <video
          className={slots.media()}
          src={src}
          poster={poster}
          // sound never autoplays: ambience is muted by construction
          muted={ambient || undefined}
          autoPlay={ambient && !stillAmbience ? true : undefined}
          loop={ambient || undefined}
          playsInline={ambient || undefined}
          controls={!ambient || stillAmbience ? true : undefined}
          onCanPlay={() => setState('ready')}
          onError={() => setState('broken')}
        />
      )
    ) : (
      <img
        className={slots.media()}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setState('ready')}
        onError={() => setState('broken')}
      />
    );

    const hasApparatus = fig !== undefined || caption || credit;

    return (
      <figure ref={ref} className={cn(slots.root(), className)} {...props}>
        <div
          className={slots.frame()}
          style={{ aspectRatio: typeof aspect === 'number' ? String(aspect) : aspect }}
          data-state={state}
        >
          {state !== 'broken' ? media : null}
          {state === 'loading' ? <div aria-hidden="true" className={slots.shimmer()} /> : null}
          {state === 'broken' ? (
            <div role="img" aria-label={alt || 'media unavailable'} className={slots.broken()}>
              <span className={slots.credit()}>media unavailable</span>
            </div>
          ) : null}
        </div>
        {hasApparatus ? (
          <figcaption className={slots.caption()}>
            {fig !== undefined ? <span className={slots.figNo()}>{figLabel(fig)}</span> : null}
            {caption ? <span className={slots.title()}>{caption}</span> : null}
            {credit ? <span className={slots.credit()}>· {credit}</span> : null}
          </figcaption>
        ) : null}
      </figure>
    );
  },
);

MediaFrame.displayName = 'MediaFrame';
