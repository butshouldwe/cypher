// TODO(token): allow 200px, 40px, 60px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Lightbox, type LightboxItem } from './lightbox';

const items: LightboxItem[] = [
  { id: 'one', src: '/one.jpg', alt: 'Plate one', caption: 'Harbour at dusk', credit: 'Survey' },
  { id: 'two', src: '/two.jpg', alt: 'Plate two', caption: 'Kiln interior' },
  { id: 'three', src: '/three.jpg', alt: 'Plate three' },
];

/** Controlled harness — the shape Gallery uses. */
function Harness({ initial, urlParam }: { initial: string | null; urlParam?: string }) {
  const [openId, setOpenId] = useState<string | null>(initial);
  return <Lightbox items={items} open={openId} onOpenChange={setOpenId} urlParam={urlParam} />;
}

const stage = () => document.querySelector('[data-lightbox-stage]') as HTMLElement;
const frame = () => document.querySelector('.cy-lightbox-frame') as HTMLElement;

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Lightbox', () => {
  it('opens as a WAI dialog with stage image, apparatus, and plate counter', () => {
    render(<Harness initial="two" />);
    const dialog = screen.getByRole('dialog', { name: 'Media lightbox' });
    expect(dialog.textContent).toContain('02 / 03');
    expect(screen.getByAltText('Plate two')).toBeDefined();
    expect(screen.getByText('Kiln interior')).toBeDefined();
  });

  it('always reserves the caption row so paging never shifts the stage', () => {
    // plate three carries no caption or credit; the apparatus row must still
    // render (min-h reserved) so the stage height is identical to a captioned
    // plate and the image does not jump when you page onto it.
    render(<Harness initial="three" />);
    const reserved = [...document.querySelectorAll('div')].some((element) =>
      element.className.includes('min-h-[2.5rem]'),
    );
    expect(reserved).toBe(true);
  });

  it('paging swaps the active stage image both ways', () => {
    render(<Harness initial="one" />);
    fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
    expect(screen.getByAltText('Plate two')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Previous media' }));
    expect(screen.getByAltText('Plate one')).toBeDefined();
  });

  it('stays closed at null and renders nothing for empty items', () => {
    const { container } = render(<Lightbox items={[]} open="one" />);
    expect(container.firstChild).toBeNull();
    render(<Harness initial={null} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deep-links: uncontrolled mount reads ?media=<id>', () => {
    window.history.replaceState(null, '', '/?media=three');
    render(<Lightbox items={items} urlParam="media" />);
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByAltText('Plate three')).toBeDefined();
  });

  it('ignores a deep link to an unknown id', () => {
    window.history.replaceState(null, '', '/?media=nope');
    render(<Lightbox items={items} urlParam="media" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the URL in sync while navigating and clears it on close', async () => {
    render(<Harness initial="one" urlParam="media" />);
    expect(window.location.search).toBe('?media=one');
    fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
    expect(window.location.search).toBe('?media=two');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(window.location.search).toBe('');
    // Exit transition resolves async (getAnimations) before unmount.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('arrows navigate and disable honestly at the ends', () => {
    render(<Harness initial="one" />);
    const previous = () =>
      screen.getByRole('button', { name: 'Previous media' }) as HTMLButtonElement;
    const next = () => screen.getByRole('button', { name: 'Next media' }) as HTMLButtonElement;
    expect(previous().disabled).toBe(true);
    fireEvent.click(next());
    fireEvent.click(next());
    expect(next().disabled).toBe(true);
    expect(screen.getByAltText('Plate three')).toBeDefined();
  });

  it('filmstrip jumps anywhere and marks the active plate', () => {
    render(<Harness initial="one" />);
    const thumb = screen.getByRole('button', { name: 'Show Plate three' });
    fireEvent.click(thumb);
    expect(
      screen.getByRole('button', { name: 'Show Plate three' }).getAttribute('aria-current'),
    ).toBe('true');
    expect(screen.getByAltText('Plate three')).toBeDefined();
  });

  it('keyboard: arrows, Home, End on the dialog itself', () => {
    render(<Harness initial="two" />);
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(screen.getByAltText('Plate three')).toBeDefined();
    fireEvent.keyDown(dialog, { key: 'Home' });
    expect(screen.getByAltText('Plate one')).toBeDefined();
    fireEvent.keyDown(dialog, { key: 'End' });
    expect(screen.getByAltText('Plate three')).toBeDefined();
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(screen.getByAltText('Plate two')).toBeDefined();
  });

  it('escape closes through Base UI and reports null', () => {
    const onOpenChange = vi.fn();
    render(<Lightbox items={items} open="one" onOpenChange={onOpenChange} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(null);
  });

  it('preloads exactly the neighbors', () => {
    render(<Harness initial="two" />);
    const hidden = [...document.querySelectorAll('img[aria-hidden="true"]')].map((img) =>
      img.getAttribute('src'),
    );
    expect(hidden).toContain('/one.jpg');
    expect(hidden).toContain('/three.jpg');
  });

  it('drag-down past the distance threshold dismisses', async () => {
    render(<Harness initial="one" />);
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 200, clientY: 300 });
    expect(frame().style.transform).toContain('translateY(200px)');
    expect(frame().dataset['dismissing']).toBe('true');
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 200, clientY: 300 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('a short pull springs back instead of dismissing', () => {
    render(<Harness initial="one" />);
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 200, clientY: 135 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 200, clientY: 135 });
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(frame().style.transform).toBe('');
  });

  it('double-tap zooms in anchored at the tap, double-tap again resets', () => {
    render(<Harness initial="one" />);
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    expect(frame().style.transform).toContain('scale(2.5)');
    expect(frame().dataset['zoomed']).toBe('true');
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    expect(frame().style.transform).toBe('');
    expect(frame().dataset['zoomed']).toBe('false');
  });

  it('when zoomed, a single-pointer drag pans instead of dismissing', () => {
    render(<Harness initial="one" />);
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 340, clientY: 260 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 340, clientY: 260 });
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(frame().style.transform).toContain('translate(40px, 60px)');
  });

  it('wheel zooms toward the cursor', () => {
    render(<Harness initial="one" />);
    fireEvent.wheel(stage(), { deltaY: -500, clientX: 300, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.wheel(stage(), { deltaY: 2000, clientX: 300, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('false');
  });

  it('pinch zooms with two pointers', () => {
    render(<Harness initial="one" />);
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 100, clientY: 200 });
    fireEvent.pointerDown(stage(), { pointerId: 2, clientX: 140, clientY: 200 });
    fireEvent.pointerMove(stage(), { pointerId: 2, clientX: 180, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.pointerUp(stage(), { pointerId: 2, clientX: 180, clientY: 200 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 100, clientY: 200 });
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('navigating resets the zoom for the fresh plate', () => {
    render(<Harness initial="one" />);
    fireEvent.wheel(stage(), { deltaY: -500, clientX: 0, clientY: 0 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
    expect(frame().dataset['zoomed']).toBe('false');
    expect(frame().style.transform).toBe('');
  });
});
it('defers distant filmstrip images without removing keyboard targets', () => {
  const gallery = Array.from({ length: 100 }, (_, index) => ({
    id: String(index),
    src: `/photo-${index}.jpg`,
    thumb: `/thumb-${index}.jpg`,
  }));
  render(<Lightbox items={gallery} open="0" />);
  const strip = screen.getByRole('group', { name: 'All media' });
  const buttons = strip.querySelectorAll('button');
  expect(buttons).toHaveLength(100);
  expect(buttons[0]!.querySelector('img')?.getAttribute('src')).toBe('/thumb-0.jpg');
  expect(buttons[99]!.querySelector('img')?.getAttribute('loading')).toBe('lazy');
});
