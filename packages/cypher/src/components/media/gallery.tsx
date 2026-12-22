import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { MediaFrame } from './media-frame';
import { Lightbox, readLightboxDeepLink, type LightboxItem } from './lightbox';
import { Masonry } from './masonry';
import { gallery } from './gallery.variants';

export interface GalleryItem extends LightboxItem {
  /** Locked aspect for the wall tile (zero CLS); the lightbox stage is free. */
  aspect?: number | string;
}

export interface GalleryProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  items: GalleryItem[];
  /** Wall layout: balanced masonry (default) or a uniform grid. */
  layout?: 'masonry' | 'grid';
  columnWidth?: string;
  gap?: string;
  /** Deep link handed through to the Lightbox: ?<param>=<id>. */
  urlParam?: string;
  /** Show FIG numbers, captions, credits on the wall (always in the lightbox). */
  captions?: boolean;
  /** aria-label for the lightbox dialog. */
  label?: string;
}

/*
 * Gallery — the composite (§4): a Masonry (or grid) of MediaFrames wired to
 * one Lightbox with filmstrip. The one-prop promise: hand it the image list
 * and the surface has gallery mode — tiles are real buttons in DOM order,
 * each marked data-media-id so the lightbox FLIP-zooms from the exact tile.
 */
/** @summary Opens images from a grid or masonry layout in a shared lightbox. */
export const Gallery = forwardRef<HTMLDivElement, GalleryProps>(
  (
    {
      items,
      layout = 'masonry',
      columnWidth = '16rem',
      gap = 'var(--cy-stack)',
      urlParam,
      captions = false,
      label,
      className,
      ...props
    },
    ref,
  ) => {
    const slots = gallery();
    const [openId, setOpenId] = useState<string | null>(() =>
      readLightboxDeepLink(urlParam, items),
    );

    const tiles = items.map((item, index) => (
      <MediaFrame
        key={item.id}
        {...(item.aspect !== undefined && { aspect: item.aspect })}
        {...(captions && { fig: index + 1, caption: item.caption, credit: item.credit })}
      >
        <button
          type="button"
          data-media-id={item.id}
          aria-label={`Open ${item.alt || item.id}`}
          className={slots.tile()}
          onClick={() => setOpenId(item.id)}
        >
          <img
            className={slots.tileImg()}
            src={item.thumb ?? item.src}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </button>
      </MediaFrame>
    ));

    return (
      <div ref={ref} className={cn(slots.root(), className)} {...props}>
        {layout === 'masonry' ? (
          <Masonry columnWidth={columnWidth} gap={gap}>
            {tiles}
          </Masonry>
        ) : (
          <div
            className={slots.grid()}
            style={{
              gridTemplateColumns: `repeat(auto-fill, minmax(min(${columnWidth}, 100%), 1fr))`,
              gap,
            }}
          >
            {tiles}
          </div>
        )}
        <Lightbox
          items={items}
          open={openId}
          onOpenChange={setOpenId}
          urlParam={urlParam}
          label={label}
        />
      </div>
    );
  },
);

Gallery.displayName = 'Gallery';
