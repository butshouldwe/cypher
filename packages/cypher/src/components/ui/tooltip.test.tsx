import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tooltip, TooltipProvider } from './tooltip';

const renderTip = (props?: Partial<React.ComponentProps<typeof Tooltip>>) =>
  render(
    <TooltipProvider>
      <Tooltip content="hint text" {...props}>
        <button>target</button>
      </Tooltip>
    </TooltipProvider>,
  );

describe('Tooltip', () => {
  it('reveals on focus for keyboard users', async () => {
    renderTip();
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    expect(tip.textContent).toContain('hint text');
  });

  it('describes the trigger via aria-describedby (APG tooltip pattern)', async () => {
    renderTip();
    const trigger = screen.getByRole('button', { name: 'target' });
    fireEvent.focus(trigger);
    const tip = await screen.findByRole('tooltip');
    // The hint must be announced against the focusable element itself.
    expect(tip.id).toBeTruthy();
    expect(trigger.getAttribute('aria-describedby')).toBe(tip.id);
  });

  it('dismisses on Escape (WCAG 1.4.13)', async () => {
    renderTip();
    const trigger = screen.getByRole('button', { name: 'target' });
    fireEvent.focus(trigger);
    await screen.findByRole('tooltip');
    fireEvent.keyDown(trigger, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('keeps a reduced-motion path and cannot swallow taps on touch', async () => {
    renderTip();
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    expect(tip.className).toContain('motion-reduce:transition-none');
    // Non-load-bearing hint: never intercept a tap, never overflow the viewport.
    expect(tip.className).toContain('pointer-events-none');
    expect(tip.className).toContain('max-w-[min(18rem,var(--available-width))]');
  });

  it('transitions real animatable properties, never transform (no snap)', async () => {
    renderTip();
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    // Tailwind v4's scale/translate utilities feed the `scale`/`translate`
    // properties, not `transform`, so the transition must name them.
    expect(tip.className).toContain('transition-[opacity,translate,scale]');
    expect(tip.className).not.toContain('transition-[opacity,transform]');
  });

  it('anchors a pointer that assistive tech ignores', async () => {
    renderTip();
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    // The arrow is decorative: present in the plate, hidden from the a11y tree,
    // and never part of the announced description.
    const arrow = tip.querySelector('[aria-hidden="true"]');
    expect(arrow).not.toBeNull();
    expect(arrow?.textContent).toBe('');
  });

  it('renders the rich title + body variant', async () => {
    render(
      <TooltipProvider>
        <Tooltip title="Retract the claim" body="It stays in the ledger.">
          <button>target</button>
        </Tooltip>
      </TooltipProvider>,
    );
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    expect(tip.textContent).toContain('Retract the claim');
    expect(tip.textContent).toContain('It stays in the ledger.');
  });

  it('renders a title-only rich hint (no body)', async () => {
    render(
      <TooltipProvider>
        <Tooltip title="Retract the claim">
          <button>target</button>
        </Tooltip>
      </TooltipProvider>,
    );
    fireEvent.focus(screen.getByRole('button', { name: 'target' }));
    const tip = await screen.findByRole('tooltip');
    expect(tip.textContent).toContain('Retract the claim');
  });
});
