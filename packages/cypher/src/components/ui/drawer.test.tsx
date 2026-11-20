import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Drawer, DrawerClose } from './drawer';

const SIDES = ['right', 'left', 'bottom', 'top'] as const;
const SWIPE_BY_SIDE = { right: 'right', left: 'left', bottom: 'down', top: 'up' } as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Drawer', () => {
  it('opens from its trigger and closes from the header', () => {
    render(
      <Drawer trigger={<button>open</button>} title="Inspector">
        content
      </Drawer>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByText('Inspector')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'close' }));
  });

  it('renders the trigger onto the caller element, not a contents wrapper', () => {
    render(
      <Drawer trigger={<button>open</button>} title="Inspector">
        content
      </Drawer>,
    );
    // Base UI stamps the dialog-trigger ARIA onto the element it renders as. If
    // it landed on the real button, the button carries it; a span.contents
    // wrapper would have taken it instead.
    expect(screen.getByRole('button', { name: 'open' }).getAttribute('aria-haspopup')).toBe(
      'dialog',
    );
  });

  it('wraps the popup in a Viewport so Base UI keeps swipe + touch scroll-locking enabled', () => {
    // Base UI logs `console.error("Base UI: <Drawer.Popup> expected to be
    // rendered within <Drawer.Viewport>...")` when the viewport is missing.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <Drawer open title="Inspector">
        content
      </Drawer>,
    );
    const viewportWarning = errorSpy.mock.calls.some((args) =>
      args.some((a) => typeof a === 'string' && a.includes('<Drawer.Viewport>')),
    );
    expect(viewportWarning).toBe(false);
  });

  it('dismisses each side toward its own off-screen edge', () => {
    for (const side of SIDES) {
      const { unmount } = render(
        <Drawer open side={side} title="Inspector">
          content
        </Drawer>,
      );
      expect(screen.getByRole('dialog').getAttribute('data-swipe-direction')).toBe(
        SWIPE_BY_SIDE[side],
      );
      unmount();
    }
  });

  it('animates the slide on translate, not transform, so it never snaps', () => {
    render(
      <Drawer open title="Inspector">
        content
      </Drawer>,
    );
    const panel = screen.getByRole('dialog').className;
    expect(panel).toContain('transition-[opacity,translate]');
    expect(panel).not.toContain('transition-transform');
  });

  it('pads every side against the notch and home indicator (safe-area insets)', () => {
    for (const side of SIDES) {
      const { unmount } = render(
        <Drawer open side={side} title="Inspector">
          content
        </Drawer>,
      );
      expect(screen.getByRole('dialog').className).toContain('env(safe-area-inset');
      unmount();
    }
  });

  it('exposes the scrollable body as a labelled, focusable group (not a landmark)', () => {
    render(
      <Drawer open title="Inspector">
        content
      </Drawer>,
    );
    const group = screen.getByRole('group', { name: 'Inspector' });
    expect(group.getAttribute('tabindex')).toBe('0');
    expect(group.className).toContain('overflow-y-auto');
  });

  it('traps focus inside the panel when opened', async () => {
    render(
      <Drawer trigger={<button>open</button>} title="Inspector">
        content
      </Drawer>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  it('closes on Escape', () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange} title="Inspector">
        content
      </Drawer>,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange.mock.calls.some(([open]) => open === false)).toBe(true);
  });

  it('dismisses from a footer DrawerClose action', async () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer
        open
        onOpenChange={onOpenChange}
        title="Filter records"
        footer={<DrawerClose>Apply</DrawerClose>}
      >
        content
      </Drawer>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() =>
      expect(onOpenChange.mock.calls.some(([open]) => open === false)).toBe(true),
    );
  });

  it('is reduced-motion safe on the sliding panel', () => {
    render(
      <Drawer open title="Inspector">
        content
      </Drawer>,
    );
    expect(document.body.innerHTML).toContain('motion-reduce:transition-none');
  });
});
