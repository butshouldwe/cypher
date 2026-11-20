import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast, type ToastOptions } from './toast';

function Fire({ label = 'fire', ...options }: ToastOptions & { label?: string }) {
  const { toast } = useToast();
  return <button onClick={() => toast(options)}>{label}</button>;
}

function renderWithProvider(ui: ReactNode, timeout?: number) {
  return render(<ToastProvider {...(timeout !== undefined && { timeout })}>{ui}</ToastProvider>);
}

// Base UI keeps a resting toast's controls out of the AT tree until the toast is
// focused (or the stack is expanded on hover); focusing the viewport is how a
// keyboard user reaches them, so the interaction tests focus it first.
function focusViewport() {
  fireEvent.focus(screen.getByRole('region', { name: 'Notifications' }));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Toast', () => {
  it('adds a toast imperatively through the provider', async () => {
    renderWithProvider(<Fire title="Filed." description="On the record." tone="success" />);
    fireEvent.click(screen.getByRole('button', { name: 'fire' }));
    expect(await screen.findByText('Filed.')).toBeDefined();
    expect(screen.getByText('On the record.')).toBeDefined();
  });

  describe('motion', () => {
    it('is reduced-motion safe', () => {
      renderWithProvider(<Fire title="Filed." />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      expect(document.body.innerHTML).toContain('motion-reduce:transition-none');
    });

    it('animates enter/exit on the translate property, never transform (no snap)', () => {
      renderWithProvider(<Fire title="Filed." tone="info" />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      const root = screen.getByRole('dialog');
      expect(root.className).toContain('transition-[opacity,translate]');
      expect(root.className).not.toContain('transition-[opacity,transform]');
      // Swipe follows the finger through the same translate channel.
      expect(root.className).toContain(
        'data-[swiping]:[translate:var(--toast-swipe-movement-x)_var(--toast-swipe-movement-y)]',
      );
    });
  });

  describe('severity, never colour alone (WCAG 1.4.1)', () => {
    it('announces cautionary tones assertively, carrying the severity word', () => {
      renderWithProvider(<Fire title="Red flag raised." tone="error" />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      // Base UI mirrors high-priority toasts into an assertive alert live region.
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Error:');
      expect(alert.textContent).toContain('Red flag raised.');
      // The visible root escalates to alertdialog and is aria-hidden to avoid a double read.
      expect(screen.getByRole('alertdialog', { hidden: true })).toBeDefined();
    });

    it('announces informational tones politely, carrying the severity word', () => {
      renderWithProvider(<Fire title="Filed." tone="info" />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      expect(screen.queryByRole('alert')).toBeNull();
      const root = screen.getByRole('dialog');
      // The polite region announces the visible subtree, including the sr-only word.
      expect(root.textContent).toContain('Note:');
      expect(screen.getByRole('region', { name: 'Notifications' })).toBeDefined();
    });

    it('draws a decorative severity mark tinted from the tone token', () => {
      renderWithProvider(<Fire title="Evidence thin." tone="warning" />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      const root = screen.getByRole('alertdialog', { hidden: true });
      const mark = root.querySelector('svg[aria-hidden="true"]') as SVGElement;
      expect(mark).not.toBeNull();
      expect(mark.getAttribute('class')).toContain('text-status-proposed');
    });
  });

  describe('action', () => {
    it('renders an action chip that fires its callback', () => {
      const onAction = vi.fn();
      renderWithProvider(
        <Fire title="Red flag raised." tone="error" actionLabel="review" onAction={onAction} />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      focusViewport();
      fireEvent.click(screen.getByRole('button', { name: 'review' }));
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('omits the action chip when no label is given', () => {
      renderWithProvider(<Fire title="Filed." />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      focusViewport();
      expect(screen.getByRole('button', { name: 'Dismiss' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'review' })).toBeNull();
    });
  });

  describe('dismissal', () => {
    it('exposes the close control to assistive tech once the toast is focused', () => {
      renderWithProvider(<Fire title="Filed." />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      // Resting/collapsed: the close is present in the DOM but aria-hidden.
      expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
      focusViewport();
      expect(screen.getByRole('button', { name: 'Dismiss' })).toBeDefined();
    });

    it('dismisses manually through the close control', async () => {
      renderWithProvider(<Fire title="Filed." />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      expect(screen.getByText('Filed.')).toBeDefined();
      focusViewport();
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
      await waitFor(() => expect(screen.queryByText('Filed.')).toBeNull());
    });

    it('auto-dismisses after the timeout elapses', async () => {
      vi.useFakeTimers();
      renderWithProvider(<Fire title="Filed." />, 1000);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      expect(screen.getByText('Filed.')).toBeDefined();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500);
      });
      expect(screen.queryByText('Filed.')).toBeNull();
    });

    it('persists when the timeout is disabled with 0', async () => {
      vi.useFakeTimers();
      renderWithProvider(<Fire title="Filed." timeout={0} />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10000);
      });
      expect(screen.getByText('Filed.')).toBeDefined();
    });
  });

  it('stacks multiple toasts in the viewport', () => {
    function Pair() {
      const { toast } = useToast();
      return (
        <button
          onClick={() => {
            toast({ title: 'Filed.' });
            toast({ title: 'Claim accepted.', tone: 'success' });
          }}
        >
          fire two
        </button>
      );
    }
    renderWithProvider(<Pair />);
    fireEvent.click(screen.getByRole('button', { name: 'fire two' }));
    expect(screen.getByText('Filed.')).toBeDefined();
    expect(screen.getByText('Claim accepted.')).toBeDefined();
  });

  describe('mobile', () => {
    it('exposes safe-area insets and a swipe-ready surface for touch', () => {
      renderWithProvider(<Fire title="Filed." tone="info" />);
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      const region = screen.getByRole('region', { name: 'Notifications' });
      expect(region.className).toContain('env(safe-area-inset-bottom)');
      expect(screen.getByRole('dialog').className).toContain('touch-none');
    });

    it('floors the close and action controls to the touch target', () => {
      renderWithProvider(
        <Fire title="Red flag raised." tone="error" actionLabel="review" onAction={() => {}} />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'fire' }));
      focusViewport();
      expect(screen.getByRole('button', { name: 'Dismiss' }).className).toContain(
        'pointer-coarse:size-[var(--cy-target-min)]',
      );
      expect(screen.getByRole('button', { name: 'review' }).className).toContain(
        'min-h-[var(--cy-target-min)]',
      );
    });
  });
});
