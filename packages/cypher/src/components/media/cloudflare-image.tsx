import type { ComponentPropsWithoutRef } from 'react';

export type CloudflareImageFit = 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
export type CloudflareImageFormat = 'auto' | 'webp' | 'avif' | 'json';

/** Explicit `undefined` means "omit" — cloudflareImageUrl filters it (the
 *  designed contract, asserted by its tests), so the types say so too. */
export interface CloudflareImageTransform {
  width?: number | undefined;
  height?: number | undefined;
  quality?: number | undefined;
  fit?: CloudflareImageFit | undefined;
  format?: CloudflareImageFormat | undefined;
  dpr?: number | undefined;
}

/** A five-step ladder wide enough for a lightbox stage image; overridable per use. */
const DEFAULT_WIDTHS = [400, 800, 1200, 1600, 2000] as const;

/*
 * Builds Cloudflare Image Resizing URLs (`/cdn-cgi/image/<options>/<source>`),
 * not URLs for the separate Cloudflare Images product. Enable Image Resizing
 * on the zone for these URLs to work.
 */
export function cloudflareImageUrl(src: string, options: CloudflareImageTransform = {}): string {
  const params = Object.entries(options)
    .filter((entry): entry is [string, number | string] => entry[1] !== undefined)
    .map(([key, value]) => `${key}=${value}`)
    .join(',');
  if (!params) return src;
  // Cloudflare accepts either a path relative to the zone or a fully
  // qualified source URL directly after the options segment — both pass
  // through unencoded per Cloudflare's own docs.
  const source = src.replace(/^\//, '');
  return `/cdn-cgi/image/${params}/${source}`;
}

/** Builds a `srcset` string: one `/cdn-cgi/image/` transform per width. */
export function cloudflareSrcSet(
  src: string,
  widths: readonly number[] = DEFAULT_WIDTHS,
  options: Omit<CloudflareImageTransform, 'width'> = {},
): string {
  return widths
    .map((width) => `${cloudflareImageUrl(src, { ...options, width })} ${width}w`)
    .join(', ');
}

export interface CloudflareImageProps extends Omit<
  ComponentPropsWithoutRef<'img'>,
  'src' | 'srcSet'
> {
  /** Zone-relative path or fully qualified URL of the source asset. */
  src: string;
  alt: string;
  /** Source widths to generate. Defaults to a five-step responsive ladder. */
  widths?: readonly number[];
  /** Passed straight to the rendered `sizes` attribute. */
  sizes?: string;
  quality?: number;
  fit?: CloudflareImageFit;
  format?: CloudflareImageFormat;
}

/**
 * A Cypher responsive `<img>` with Cloudflare `/cdn-cgi/image/` transforms
 * in `src` and `srcSet`. It does not depend on Argus or Lightbox. Use the
 * `src` string with `LightboxV2Item` or `ArgusItem`, or pass the `srcSet`
 * and `sizes` strings to `ArgusImageItem`.
 * @summary Builds responsive image sources using Cloudflare image transformations.
 */
export function CloudflareImage({
  src,
  alt,
  widths = DEFAULT_WIDTHS,
  sizes = '100vw',
  quality,
  fit,
  format = 'auto',
  loading = 'lazy',
  decoding = 'async',
  ...props
}: CloudflareImageProps) {
  const options = { quality, fit, format };
  const largest = widths[widths.length - 1];
  return (
    <img
      src={cloudflareImageUrl(src, { ...options, width: largest })}
      srcSet={cloudflareSrcSet(src, widths, options)}
      sizes={sizes}
      alt={alt}
      loading={loading}
      decoding={decoding}
      {...props}
    />
  );
}
