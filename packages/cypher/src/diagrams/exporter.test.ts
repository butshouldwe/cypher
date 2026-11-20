import { afterEach, expect, it, vi } from 'vitest';
import { exportPNG } from './exporter';
const svg = (size = '100 50') => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('data-cy-content', size);
  return node;
};
const context = {} as CanvasRenderingContext2D;
const stubRejectingImage = () => {
  class ImageStub {
    onerror: ((event: Event) => void) | null = null;
    set src(_value: string) {
      this.onerror?.(new Event('error'));
    }
  }
  vi.stubGlobal('Image', ImageStub);
};
afterEach(() => vi.restoreAllMocks());
afterEach(() => vi.unstubAllGlobals());
it('revokes the SVG blob URL when image decoding fails', async () => {
  stubRejectingImage();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:diagram');
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  await expect(exportPNG(svg())).rejects.toBeInstanceOf(Event);
  expect(revoke).toHaveBeenCalledWith('blob:diagram');
});
it.each([
  ['Infinity 50', 2],
  ['0 50', 2],
  ['100 50', Number.POSITIVE_INFINITY],
  ['9000 100', 2],
  ['3000 3000', 2],
] as const)('rejects unsafe raster size %s at scale %s', async (size, scale) => {
  await expect(exportPNG(svg(size), 'diagram.png', scale)).rejects.toBeInstanceOf(RangeError);
});
it('rejects before blob creation when a 2D context is unavailable', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  await expect(exportPNG(svg())).rejects.toThrow('2D canvas context');
  expect(createUrl).not.toHaveBeenCalled();
});
