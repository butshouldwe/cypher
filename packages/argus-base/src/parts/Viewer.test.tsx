import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Root, type RootProps } from './Root';
import { Trigger } from './Trigger';
import { Viewer } from './Viewer';
import { Previous } from './Previous';
import { Next } from './Next';
import { Close } from './Close';
import { Media } from './Media';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B' },
  { id: 'c', kind: 'image', src: 'c.jpg', alt: 'C' },
];

function Gallery(props: Partial<RootProps> = {}) {
  return (
    <Root items={items} {...props}>
      <Trigger itemId="a" />
      <Viewer label="Photo viewer">
        <Media />
        <Previous />
        <Next />
        <Close />
      </Viewer>
    </Root>
  );
}

const openTrigger = (container: HTMLElement) => {
  fireEvent.click(container.querySelector('[data-argus-base-trigger]') as HTMLButtonElement);
};

const activeSrc = (container: HTMLElement) =>
  container.querySelector('[data-argus-base-frame] img')?.getAttribute('src');

describe('Viewer', () => {
  it('is a native <dialog> stamped with the aria-label, data-phase, and data-orientation contract', () => {
    const { container } = render(<Gallery />);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-label')).toBe('Photo viewer');
    expect(dialog.getAttribute('data-argus-base-viewer')).toBe('');
    expect(dialog.dataset['phase']).toBe('gaze');
    // jsdom's matchMedia stub always reports matches: false — landscape is the honest default
    // this test environment can assert; real-browser orientation switching is a VV-pass concern.
    expect(dialog.dataset['orientation']).toBe('landscape');
  });

  it('opens via showModal() when Root transitions to open, and dialog.open reflects it', () => {
    const { container } = render(<Gallery />);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(false);
    openTrigger(container);
    expect(dialog.open).toBe(true);
  });

  it('closes on the native cancel event (Esc rides cancel) and reports it via onOpenChange', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    const { container } = render(<Gallery onOpenChange={onOpenChange} />);
    openTrigger(container);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    const cancelEvent = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancelEvent);
    // We prevent the dialog's own default so we own the state transition, not the platform.
    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('restores focus to the previously-focused element on close', () => {
    const { container } = render(<Gallery />);
    const trigger = container.querySelector('[data-argus-base-trigger]') as HTMLButtonElement;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);
    openTrigger(container);
    expect(container.querySelector('dialog')).toHaveProperty('open', true);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(container.querySelector('dialog')).toHaveProperty('open', false);
    expect(document.activeElement).toBe(trigger);
  });

  it('locks body scroll while open and restores the exact prior value on close', () => {
    document.body.style.overflow = 'auto';
    const { container } = render(<Gallery />);
    openTrigger(container);
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.body.style.overflow).toBe('auto');
  });

  it('ArrowLeft/ArrowRight/Home/End navigate the active item, wrapping when loop is true', () => {
    const { container } = render(<Gallery />);
    openTrigger(container);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(activeSrc(container)).toBe('a.jpg');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(activeSrc(container)).toBe('b.jpg');
    fireEvent.keyDown(dialog, { key: 'End' });
    expect(activeSrc(container)).toBe('c.jpg');
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(activeSrc(container)).toBe('a.jpg');
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(activeSrc(container)).toBe('c.jpg');
    fireEvent.keyDown(dialog, { key: 'Home' });
    expect(activeSrc(container)).toBe('a.jpg');
  });
});
