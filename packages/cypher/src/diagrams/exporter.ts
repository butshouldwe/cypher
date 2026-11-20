/*
 * D27 — export the live SVG: serialize with resolved theme paints (CSS
 * vars computed at export time so the file stands alone), or rasterize
 * to PNG at 2x via canvas.
 */

const MAX_RASTER_DIMENSION = 16_384;
const MAX_RASTER_PIXELS = 16_777_216;

function contentSize(svg: SVGSVGElement): { width: number; height: number } | null {
  const content = svg.getAttribute('data-cy-content');
  if (!content) return null;
  const [width, height] = content.trim().split(/\s+/).map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width! <= 0 || height! <= 0) {
    throw new RangeError('Diagram dimensions must be finite positive numbers');
  }
  return { width: width!, height: height! };
}

function rasterSize(svg: SVGSVGElement, scale: number): { width: number; height: number } {
  const size = contentSize(svg) ?? svg.getBoundingClientRect();
  if (![scale, size.width, size.height].every((value) => Number.isFinite(value) && value > 0)) {
    throw new RangeError('Diagram dimensions must be finite positive numbers');
  }
  const width = Math.ceil(size.width * scale);
  const height = Math.ceil(size.height * scale);
  if (Math.max(width, height) > MAX_RASTER_DIMENSION || width * height > MAX_RASTER_PIXELS) {
    throw new RangeError('PNG export exceeds the raster size limit');
  }
  return { width, height };
}

function resolveVars(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  // Export the full content box, not the current pan/zoom crop.
  const content = contentSize(svg);
  if (content) {
    clone.setAttribute('viewBox', `0 0 ${content.width} ${content.height}`);
    clone.setAttribute('width', String(content.width));
    clone.setAttribute('height', String(content.height));
    clone.querySelector('[data-cy-viewport]')?.removeAttribute('transform');
  }
  const computed = getComputedStyle(svg);
  const resolve = (value: string) =>
    value.replace(/var\((--[a-z0-9-]+)(?:,\s*([^)]+))?\)/gi, (_, name, fallback) => {
      const resolved = computed.getPropertyValue(name).trim();
      return resolved || fallback || '#000';
    });
  clone.querySelectorAll('*').forEach((element) => {
    for (const attr of ['fill', 'stroke']) {
      const value = element.getAttribute(attr);
      if (value?.includes('var(')) element.setAttribute(attr, resolve(value));
    }
    const fontFamily = element.getAttribute('font-family');
    if (fontFamily?.includes('var(')) element.setAttribute('font-family', resolve(fontFamily));
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return new XMLSerializer().serializeToString(clone);
}

export function exportSVG(svg: SVGSVGElement, filename = 'diagram.svg'): void {
  const blob = new Blob([resolveVars(svg)], { type: 'image/svg+xml' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function exportPNG(
  svg: SVGSVGElement,
  filename = 'diagram.png',
  scale = 2,
): Promise<void> {
  const size = rasterSize(svg, scale);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('PNG export requires a 2D canvas context');
  const source = resolveVars(svg);
  const image = new Image();
  const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
  await new Promise((resolvePromise, rejectPromise) => {
    image.onload = resolvePromise;
    image.onerror = rejectPromise;
    image.src = url;
  }).finally(() => URL.revokeObjectURL(url));
  const background = getComputedStyle(svg).getPropertyValue('--cy-surface-paper').trim();
  ctx.fillStyle = background || '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}
