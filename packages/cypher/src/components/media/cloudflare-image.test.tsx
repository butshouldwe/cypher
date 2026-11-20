// TODO(token): allow 200px, 200px — fixture and contract values have no semantic token equivalent.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CloudflareImage, cloudflareImageUrl, cloudflareSrcSet } from './cloudflare-image';

describe('cloudflareImageUrl', () => {
  it('builds a /cdn-cgi/image/ transform URL from options', () => {
    expect(
      cloudflareImageUrl('/uploads/photo.jpg', { width: 800, quality: 80, format: 'auto' }),
    ).toBe('/cdn-cgi/image/width=800,quality=80,format=auto/uploads/photo.jpg');
  });

  it('passes a fully qualified source URL through unencoded after the options', () => {
    expect(cloudflareImageUrl('https://example.com/photo.jpg', { width: 400 })).toBe(
      '/cdn-cgi/image/width=400/https://example.com/photo.jpg',
    );
  });

  it('drops undefined options and returns the bare src with no options at all', () => {
    expect(cloudflareImageUrl('/uploads/photo.jpg', { width: undefined })).toBe(
      '/uploads/photo.jpg',
    );
    expect(cloudflareImageUrl('/uploads/photo.jpg')).toBe('/uploads/photo.jpg');
  });

  it('strips a leading slash from a relative source before the transform path', () => {
    expect(cloudflareImageUrl('/uploads/photo.jpg', { width: 100 })).not.toContain('//uploads');
  });
});

describe('cloudflareSrcSet', () => {
  it('emits one transform per width with a trailing w descriptor', () => {
    const srcSet = cloudflareSrcSet('/uploads/photo.jpg', [400, 800], { quality: 70 });
    expect(srcSet).toBe(
      '/cdn-cgi/image/quality=70,width=400/uploads/photo.jpg 400w, ' +
        '/cdn-cgi/image/quality=70,width=800/uploads/photo.jpg 800w',
    );
  });
});

describe('CloudflareImage', () => {
  it('renders an img with a srcset ladder and the widest step as src', () => {
    render(<CloudflareImage src="/uploads/photo.jpg" alt="A photo" widths={[400, 800, 1200]} />);
    const img = screen.getByAltText('A photo') as HTMLImageElement;
    expect(img.src).toContain('width=1200');
    expect(img.srcset).toContain('400w');
    expect(img.srcset).toContain('800w');
    expect(img.srcset).toContain('1200w');
  });

  it('defaults sizes to 100vw, format to auto, loading to lazy, decoding to async', () => {
    render(<CloudflareImage src="/uploads/photo.jpg" alt="A photo" />);
    const img = screen.getByAltText('A photo') as HTMLImageElement;
    expect(img.sizes).toBe('100vw');
    expect(img.src).toContain('format=auto');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
  });

  it('forwards quality, fit, and a custom sizes string', () => {
    render(
      <CloudflareImage
        src="/uploads/photo.jpg"
        alt="A photo"
        quality={60}
        fit="cover"
        sizes="200px"
      />,
    );
    const img = screen.getByAltText('A photo') as HTMLImageElement;
    expect(img.sizes).toBe('200px');
    expect(img.src).toContain('quality=60');
    expect(img.src).toContain('fit=cover');
  });
});
