import type { ReactNode } from 'react';

/**
 * Fields every gallery item carries. `alt` is required by design: an
 * inaccessible gallery should be a type error, not a footgun.
 */
interface ArgusItemBase {
  /** Stable unique id — anchors triggers, deep links, and transition scoping. */
  id: string;
  /** Required alternative text for the media. */
  alt: string;
  /** Optional caption/credit content, rendered by `Argus.Caption`. */
  caption?: ReactNode;
  /** Filmstrip thumbnail source; defaults to the media source. */
  thumb?: string;
}

export interface ArgusImageItem extends ArgusItemBase {
  kind?: 'image';
  src: string;
  srcSet?: string;
  sizes?: string;
}

export interface ArgusVideoItem extends ArgusItemBase {
  kind: 'video';
  src: string;
  poster?: string;
  muted?: boolean;
  playsInline?: boolean;
}

export type ArgusItem = ArgusImageItem | ArgusVideoItem;

/** The Shadow → Aperture → Gaze arc, exposed via data-phase. */
export type ArgusPhase = 'shadow' | 'aperture' | 'gaze';

export type FilmstripSide = 'top' | 'bottom' | 'left' | 'right';
