import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Popover } from './popover';

describe('Popover', () => {
  it('R2: gives the body label precedence without renaming the popover', () => {
    render(
      <Popover open trigger={<button>Note</button>} title="Method" bodyLabel="Study design">
        Sampled weekly.
      </Popover>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Method' });
    expect(within(dialog).queryByRole('group', { name: 'Study design' })).not.toBeNull();
  });

  it('renders the trigger onto the caller element and wires the aria state onto it', async () => {
    render(
      <Popover trigger={<button>note</button>} title="Note">
        body text
      </Popover>,
    );
    // The real button is the trigger; the aria state lives on it, not on a
    // display:contents wrapper.
    const trigger = screen.getByRole('button', { name: 'note' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    // the trigger controls the popup it opened
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.getAttribute('id'));
    // a titled popup is labelled by its title
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(within(dialog).getByText('body text')).toBeDefined();
  });

  it('exposes the scrollable body as a focusable named group, never a region landmark', async () => {
    render(
      <Popover trigger={<button>note</button>} title="Method">
        body text
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'note' }));
    const dialog = await screen.findByRole('dialog');
    const group = within(dialog).getByRole('group');
    expect(group.getAttribute('tabindex')).toBe('0');
    expect(group.getAttribute('aria-label')).toBe('Method');
    // a `region` would mint a page landmark for every open popover
    expect(within(dialog).queryByRole('region')).toBeNull();
  });

  it('closes on Escape and restores focus to the trigger', async () => {
    render(
      <Popover trigger={<button>note</button>} title="Note">
        body text
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'note' });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it('closes on an outside tap', async () => {
    render(
      <div>
        <span data-testid="outside">outside</span>
        <Popover trigger={<button>note</button>} title="Note">
          body text
        </Popover>
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'note' });
    fireEvent.click(trigger);
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByTestId('outside'));
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
  });

  it('renders a title-less popup without a dangling aria-labelledby', async () => {
    render(<Popover trigger={<button>note</button>}>body only</Popover>);
    fireEvent.click(screen.getByRole('button', { name: 'note' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();
    // the body group still names itself so a screen reader announces it
    expect(within(dialog).getByRole('group').getAttribute('aria-label')).toBe('Details');
    expect(within(dialog).getByText('body only')).toBeDefined();
  });

  it('clamps the popup to the viewport so it stays on-screen on mobile', async () => {
    render(
      <Popover trigger={<button>note</button>} title="Note">
        body text
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'note' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.className).toContain('max-w-[min(20rem,var(--available-width))]');
  });

  it('transitions opacity, translate and scale as standalone properties, reduced-motion safe', async () => {
    render(
      <Popover trigger={<button>note</button>} title="Note" open>
        body text
      </Popover>,
    );
    const dialog = await screen.findByRole('dialog');
    // the transform-snap fix: translate + scale are real animatable properties,
    // not a combined `transform` Tailwind v4 would never transition.
    expect(dialog.className).toContain('transition-[opacity,translate,scale]');
    expect(dialog.className).toContain('motion-reduce:transition-none');
  });
});
