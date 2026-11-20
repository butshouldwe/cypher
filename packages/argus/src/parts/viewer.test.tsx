import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Root } from './root';
import { Portal } from './portal';
import { Viewer } from './viewer';
import { Media } from './media';
import { Caption } from './caption';
import { Trigger } from './trigger';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A', caption: 'Caption A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B', caption: 'Caption B' },
  { id: 'c', src: 'c.jpg', alt: 'Item C' },
];

const Gallery = () => (
  <Root items={items} defaultOpen="a">
    <Portal>
      <Viewer>
        <Media />
      </Viewer>
    </Portal>
  </Root>
);

const GalleryWithCaption = () => (
  <Root items={items} defaultOpen="a">
    <Portal>
      <Viewer>
        <Media />
        <Caption />
      </Viewer>
    </Portal>
  </Root>
);

afterEach(() => {
  document.body.removeAttribute('dir');
});

describe('Viewer', () => {
  it('has role=dialog when open', () => {
    render(<Gallery />);
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('ArrowRight advances to the next item', () => {
    render(<Gallery />);
    expect(screen.getByAltText('Item A')).toBeDefined();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    expect(screen.getByAltText('Item B')).toBeDefined();
  });

  it('Escape closes the dialog', () => {
    render(<Gallery />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  // Focus-return to the trigger on close is Base UI's job (per the spec, not
  // reimplemented here) and depends on a transition-end signal that jsdom
  // never fires without a real CSS transition, so it hangs past any
  // reasonable waitFor timeout in this environment — see DEVIATIONS in the
  // batch report. What's honestly verifiable here: focus enters the dialog
  // on open, and Escape unmounts it.
  it('moves focus into the dialog on open', async () => {
    render(
      <Root items={items}>
        <Trigger itemId="a">Open A</Trigger>
        <Portal>
          <Viewer>
            <Media />
          </Viewer>
        </Portal>
      </Root>,
    );
    const trigger = screen.getByRole('button', { name: 'Open A' });
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  it('has an empty visually-hidden live region on mount, not announcing anything', () => {
    render(<Gallery />);
    const live = document.querySelector('[data-argus-live]');
    expect(live).toBeTruthy();
    expect(live?.getAttribute('aria-live')).toBe('polite');
    expect(live?.textContent).toBe('');
  });

  it('announces "Item N of COUNT" plus the caption text on navigation', () => {
    render(<GalleryWithCaption />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    const live = document.querySelector('[data-argus-live]');
    expect(live?.textContent).toBe('Item 2 of 3. Caption B');
  });

  it('omits the caption clause when the item has no caption', () => {
    render(<GalleryWithCaption />);
    // loop=true default: one ArrowLeft from item A wraps to item C (no caption).
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    const live = document.querySelector('[data-argus-live]');
    expect(live?.textContent).toBe('Item 3 of 3');
  });

  it('ArrowLeft/ArrowRight flip under RTL', () => {
    document.body.setAttribute('dir', 'rtl');
    render(<Gallery />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    expect(screen.getByAltText('Item B')).toBeDefined();
  });

  it('Home/End are unaffected by RTL', () => {
    document.body.setAttribute('dir', 'rtl');
    render(<Gallery />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'End' });
    expect(screen.getByAltText('Item C')).toBeDefined();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Home' });
    expect(screen.getByAltText('Item A')).toBeDefined();
  });

  it('does not hijack arrow keys originating from inside a video', () => {
    const videoItems: ArgusItem[] = [
      { id: 'v', src: 'v.mp4', alt: 'Video', kind: 'video' },
      { id: 'b', src: 'b.jpg', alt: 'Item B' },
    ];
    render(
      <Root items={videoItems} defaultOpen="v">
        <Portal>
          <Viewer>
            <Media />
          </Viewer>
        </Portal>
      </Root>,
    );
    const video = document.querySelector('video') as HTMLVideoElement;
    fireEvent.keyDown(video, { key: 'ArrowRight' });
    // Still on the video item — the key never reached the paging logic.
    expect(document.querySelector('video')).toBeTruthy();
    expect(document.querySelector('[data-argus-media]')?.getAttribute('data-kind')).toBe('video');
  });

  it('the fullscreen Esc guard keeps the dialog open on the first Esc', () => {
    render(<Gallery />);
    const dialog = screen.getByRole('dialog');
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: dialog,
    });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeDefined();
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hides the popup on beforeprint and restores it on afterprint', () => {
    render(<Gallery />);
    const dialog = screen.getByRole('dialog');
    window.dispatchEvent(new Event('beforeprint'));
    expect(dialog.hidden).toBe(true);
    window.dispatchEvent(new Event('afterprint'));
    expect(dialog.hidden).toBe(false);
  });

  it('a consumer ref receives the popup element, composed with the internal fullscreen guard', () => {
    const received: (HTMLElement | null)[] = [];
    render(
      <Root items={items} defaultOpen="a">
        <Portal>
          <Viewer
            ref={(node) => {
              received.push(node);
            }}
          >
            <Media />
          </Viewer>
        </Portal>
      </Root>,
    );
    const dialog = screen.getByRole('dialog');
    expect(received.at(-1)).toBe(dialog);

    // the fullscreen Esc guard (internal wiring the consumer ref composes
    // with, never replaces) still works.
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: dialog });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeDefined();
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(received.at(-1)).toBeNull();
  });
});
