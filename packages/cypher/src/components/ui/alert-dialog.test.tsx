import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AlertDialog, AlertDialogClose } from './alert-dialog';

const closedWith = (fn: ReturnType<typeof vi.fn>) =>
  fn.mock.calls.some((call) => call[0] === false);

describe('AlertDialog', () => {
  it('opens from its trigger with alertdialog semantics', () => {
    render(
      <AlertDialog trigger={<button>go</button>} title="Sure?" footer={<button>yes</button>} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'go' }));
    expect(screen.getByRole('alertdialog')).toBeDefined();
  });

  it('supports controlled open', () => {
    render(<AlertDialog open title="Visible" footer={<button>ok</button>} />);
    expect(screen.getByRole('alertdialog')).toBeDefined();
  });

  it('names itself by its title and describes itself by its description', () => {
    render(
      <AlertDialog
        open
        title="Delete permanently?"
        description="No strikethrough."
        footer={<button>ok</button>}
      />,
    );
    const popup = screen.getByRole('alertdialog');
    const labelledby = popup.getAttribute('aria-labelledby');
    const describedby = popup.getAttribute('aria-describedby');
    expect(labelledby).toBeTruthy();
    expect(describedby).toBeTruthy();
    expect(document.getElementById(labelledby!)?.textContent).toBe('Delete permanently?');
    expect(document.getElementById(describedby!)?.textContent).toBe('No strikethrough.');
  });

  it('leaves off aria-describedby when no description is provided', () => {
    render(<AlertDialog open title="Just a title" footer={<button>ok</button>} />);
    expect(screen.getByRole('alertdialog').getAttribute('aria-describedby')).toBeNull();
  });

  it('renders footer actions and body children', () => {
    render(
      <AlertDialog open title="Confirm" footer={<button>Proceed</button>}>
        <span>consequence copy</span>
      </AlertDialog>,
    );
    expect(screen.getByRole('button', { name: 'Proceed' })).toBeDefined();
    expect(screen.getByText('consequence copy')).toBeDefined();
  });

  // The defining separation from Dialog: an alert dialog cannot be dismissed by
  // tapping the backdrop or any outside pointer press. Only an explicit choice
  // (or Escape → the safe path) closes it. Base UI enforces this by forcing
  // disablePointerDismissal on for role=alertdialog; this pins that guarantee so
  // a future refactor can't silently reintroduce backdrop-to-dismiss.
  it('does not dismiss on backdrop or outside pointer press', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <AlertDialog open onOpenChange={onOpenChange} title="Decide" footer={<button>ok</button>} />,
    );
    const popup = screen.getByRole('alertdialog');
    const backdrops = popup.parentElement?.querySelectorAll('[role="presentation"]') ?? [];
    expect(backdrops.length).toBeGreaterThan(0);
    backdrops.forEach((backdrop) => {
      fireEvent.pointerDown(backdrop);
      fireEvent.mouseDown(backdrop);
      fireEvent.click(backdrop);
    });
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    expect(closedWith(onOpenChange)).toBe(false);
    expect(screen.getByRole('alertdialog')).toBeDefined();
  });

  // Escape is intentionally left enabled (Base UI default; WAI-ARIA APG for the
  // alertdialog pattern). It maps to the least-destructive outcome — closing
  // without taking the consequential action — and avoids trapping keyboard users.
  it('dismisses on Escape (maps to the safe path)', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(
      <AlertDialog open onOpenChange={onOpenChange} title="Decide" footer={<button>ok</button>} />,
    );
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(closedWith(onOpenChange)).toBe(true);
  });

  it('closes on either explicit choice (both actions wired through AlertDialogClose)', () => {
    const keep = vi.fn<(open: boolean) => void>();
    const { unmount } = render(
      <AlertDialog
        open
        onOpenChange={keep}
        title="Delete permanently?"
        footer={
          <>
            <AlertDialogClose>Keep the record</AlertDialogClose>
            <AlertDialogClose>Delete anyway</AlertDialogClose>
          </>
        }
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Keep the record' }));
    expect(closedWith(keep)).toBe(true);
    unmount();

    const del = vi.fn<(open: boolean) => void>();
    render(
      <AlertDialog
        open
        onOpenChange={del}
        title="Delete permanently?"
        footer={
          <>
            <AlertDialogClose>Keep the record</AlertDialogClose>
            <AlertDialogClose>Delete anyway</AlertDialogClose>
          </>
        }
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete anyway' }));
    expect(closedWith(del)).toBe(true);
  });

  it('is reduced-motion safe on the animated sheet', () => {
    render(<AlertDialog open title="Visible" footer={<button>ok</button>} />);
    expect(document.body.innerHTML).toContain('motion-reduce:transition-none');
  });

  it('merges a custom className onto the popup', () => {
    render(<AlertDialog open className="ring-4" title="Custom" footer={<button>ok</button>} />);
    expect(screen.getByRole('alertdialog').className).toContain('ring-4');
  });
});
