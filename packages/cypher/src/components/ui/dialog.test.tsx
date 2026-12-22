import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

const closedWith = (fn: ReturnType<typeof vi.fn>) =>
  fn.mock.calls.some((call) => call[0] === false);

describe('Dialog', () => {
  it('R2: names the close control for the current dialog', () => {
    render(<Dialog open title="Edit claim" closeLabel="Close editor" />);
    expect(screen.queryByRole('button', { name: 'Close editor' })).not.toBeNull();
  });

  it('opens from its trigger with dialog semantics', () => {
    render(
      <Dialog trigger={<button>open</button>} title="Retract?" description="It stays on record." />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByText('Retract?')).toBeDefined();
  });

  it('puts the trigger role on the real button, not a display:contents wrapper', () => {
    render(<Dialog trigger={<button>open</button>} title="Visible" />);
    const trigger = screen.getByRole('button', { name: 'open' });
    // The anti-pattern parked aria-haspopup on a <span class="contents">; the
    // fix lands it on the caller's button so the accessible trigger is real.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('supports controlled open', () => {
    render(<Dialog open title="Visible" />);
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('names the dialog from its title (aria-labelledby)', () => {
    render(<Dialog open title="Retract this claim?" />);
    expect(screen.getByRole('dialog', { name: 'Retract this claim?' })).toBeDefined();
  });

  it('describes the dialog only when a description is given', () => {
    const { rerender } = render(<Dialog open title="Titled" description="More context." />);
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).not.toBeNull();
    rerender(<Dialog open title="Titled" />);
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBeNull();
  });

  it('moves focus into the dialog on open', async () => {
    render(<Dialog open title="Focus me" footer={<button>Act</button>} />);
    const dlg = screen.getByRole('dialog');
    await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
  });

  it('is reduced-motion safe on the animated sheet', () => {
    render(<Dialog open title="Visible" />);
    expect(document.body.innerHTML).toContain('motion-reduce:transition-none');
  });

  it('renders footer actions and body children', () => {
    render(
      <Dialog open title="Add evidence" footer={<button>Attach</button>}>
        <span>drop zone</span>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Attach' })).toBeDefined();
    expect(screen.getByText('drop zone')).toBeDefined();
  });

  it('renders a target-floored close control with an accessible name by default', () => {
    render(<Dialog open title="Dismiss me" />);
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.className).toContain('min-h-[var(--cy-target-min)]');
    expect(close.className).toContain('min-w-[var(--cy-target-min)]');
  });

  it('requests close when the close control is clicked', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<Dialog open onOpenChange={onOpenChange} title="Dismiss me" />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(closedWith(onOpenChange)).toBe(true);
  });

  it('omits the close control when showClose is false', () => {
    render(<Dialog open showClose={false} title="No corner close" />);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('requests close on Escape', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    render(<Dialog open onOpenChange={onOpenChange} title="Press escape" />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(closedWith(onOpenChange)).toBe(true);
  });

  it('pins the full-bleed size to the safe-area and releases the height cap', () => {
    render(<Dialog open size="full" title="Full bleed" />);
    const popup = screen.getByRole('dialog');
    expect(popup.className).toContain('max-h-none');
    expect(popup.className).toContain('env(safe-area-inset-top)');
  });

  it('merges a custom className onto the popup', () => {
    render(<Dialog open className="ring-4" title="Custom" />);
    expect(screen.getByRole('dialog').className).toContain('ring-4');
  });
});
