import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LightboxV2, type LightboxV2Item } from './lightbox-v2';

const items: LightboxV2Item[] = [
  { id: 'one', src: '/one.jpg', alt: 'Plate one', caption: 'Harbour at dusk' },
  { id: 'two', src: '/two.jpg', alt: 'Plate two', caption: 'Kiln interior' },
  { id: 'three', src: '/three.jpg', alt: 'Plate three' },
];

/** Controlled harness — the shape a future Gallery integration would use. */
function Harness({ initial, urlParam }: { initial: string | null; urlParam?: string }) {
  const [openId, setOpenId] = useState<string | null>(initial);
  return <LightboxV2 items={items} open={openId} onOpenChange={setOpenId} urlParam={urlParam} />;
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('LightboxV2', () => {
  it('opens as a WAI dialog with stage image, apparatus, and plate counter', () => {
    render(<Harness initial="two" />);
    const dialog = screen.getByRole('dialog', { name: 'Media lightbox' });
    expect(dialog.textContent).toContain('02 / 03');
    expect(screen.getByAltText('Plate two')).toBeDefined();
    expect(screen.getByText('Kiln interior')).toBeDefined();
  });

  it('always reserves the caption row so paging never shifts the stage', () => {
    // plate three carries no caption; the apparatus row must still render
    // (min-h reserved) so plate height stays identical to a captioned plate.
    render(<Harness initial="three" />);
    const reserved = [...document.querySelectorAll('div')].some((element) =>
      element.className.includes('min-h-[2.5rem]'),
    );
    expect(reserved).toBe(true);
  });

  it('paging swaps the active stage image both ways', () => {
    render(<Harness initial="one" />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(screen.getByAltText('Plate two')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' }));
    expect(screen.getByAltText('Plate one')).toBeDefined();
  });

  it('stays closed at null and renders nothing for empty items', () => {
    const { container } = render(<LightboxV2 items={[]} open="one" />);
    expect(container.firstChild).toBeNull();
    render(<Harness initial={null} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deep-links: uncontrolled mount reads ?media=<id>', () => {
    window.history.replaceState(null, '', '/?media=three');
    render(<LightboxV2 items={items} urlParam="media" />);
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByAltText('Plate three')).toBeDefined();
  });

  it('ignores a deep link to an unknown id', () => {
    window.history.replaceState(null, '', '/?media=nope');
    render(<LightboxV2 items={items} urlParam="media" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the URL in sync while navigating and clears it on close', async () => {
    render(<Harness initial="one" urlParam="media" />);
    expect(window.location.search).toBe('?media=one');
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(window.location.search).toBe('?media=two');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(window.location.search).toBe('');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('arrows navigate and wrap at the ends (loop defaults true)', () => {
    render(<Harness initial="three" />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(screen.getByAltText('Plate one')).toBeDefined();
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
    render(<LightboxV2 items={items} open="one" onOpenChange={onOpenChange} />);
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

  it('opens in planetarium (dark) ambience by default', () => {
    render(<Harness initial="one" />);
    const toggle = screen.getByRole('button', { name: 'Switch lighting' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('dialog').className).toContain('oklch(93%_0.005_260)');
  });

  it('the ambience toggle switches to gallery (bright) lighting', () => {
    render(<Harness initial="one" />);
    const toggle = screen.getByRole('button', { name: 'Switch lighting' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('dialog').className).toContain('oklch(18%_0.01_260)');
  });

  it('honors an explicit ambience="gallery" seed', () => {
    render(<LightboxV2 items={items} open="one" ambience="gallery" />);
    expect(
      screen.getByRole('button', { name: 'Switch lighting' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('places the filmstrip on the requested side', () => {
    render(<LightboxV2 items={items} open="one" filmstripSide="left" />);
    expect(document.querySelector('[data-argus-filmstrip]')?.getAttribute('data-side')).toBe(
      'left',
    );
  });
});
