import type { ReactNode } from 'react';

/**
 * Where the Filmstrip rail sits relative to the Viewer. Placement affects scroll axis and
 * arrow-key mapping, so it can't be pure consumer CSS — a later batch consumes this; Batch A
 * exports it now so the type is stable across the build.
 */
export type FilmstripSide = 'top' | 'bottom' | 'left' | 'right';

interface ArgusBaseItemBase {
  /** Stable identity — what Trigger's `itemId` and Root's active-index tracking key against. */
  id: string;
  /**
   * Required, not optional: an inaccessible gallery must be a type error, not a footgun
   * (PRD §5). CMS/content-model mapping to real alt text is a consumer adapter's job.
   */
  alt: string;
  /** Optional per-item caption/credit region content. */
  caption?: ReactNode;
  /** Optional thumbnail source for Trigger/Filmstrip rendering. */
  thumb?: string;
}

export interface ArgusBaseImageItem extends ArgusBaseItemBase {
  kind: 'image';
  src: string;
  srcSet?: string;
  sizes?: string;
}

export interface ArgusBaseVideoItem extends ArgusBaseItemBase {
  kind: 'video';
  src: string;
  poster?: string;
  muted?: boolean;
  playsInline?: boolean;
}

/** A single gallery item — image or video, discriminated on `kind`. */
export type ArgusBaseItem = ArgusBaseImageItem | ArgusBaseVideoItem;
