import { render, screen } from '@testing-library/react';
import { type ComponentProps } from 'react';
import { describe, expect, it } from 'vitest';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from './toolbar';

type RetractProps = Partial<ComponentProps<typeof ToolbarButton>>;

const Strip = ({ retract }: { retract?: RetractProps } = {}) => (
  <Toolbar aria-label="tools">
    <ToolbarGroup aria-label="Edit">
      <ToolbarButton>Annotate</ToolbarButton>
      <ToolbarButton>Cite</ToolbarButton>
    </ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarButton {...retract}>Retract</ToolbarButton>
  </Toolbar>
);

describe('Toolbar', () => {
  it('exposes horizontal toolbar semantics with a labelled group and separator', () => {
    render(<Strip />);
    const bar = screen.getByRole('toolbar', { name: 'tools' });
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(screen.getByRole('group', { name: 'Edit' })).toBeDefined();
    expect(screen.getByRole('separator')).toBeDefined();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('is a single tab stop: the first instrument is tabbable, the rest roving (-1)', () => {
    render(<Strip />);
    expect(screen.getByRole('button', { name: 'Annotate' }).getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('button', { name: 'Cite' }).getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('button', { name: 'Retract' }).getAttribute('tabindex')).toBe('-1');
  });

  it('keeps a disabled instrument focusable and marked (APG discoverable)', () => {
    render(<Strip retract={{ disabled: true }} />);
    const retract = screen.getByRole('button', { name: 'Retract' });
    // Base UI marks disabled state with data-disabled (not native :disabled),
    // which is the hook the disabled styling keys off.
    expect(retract.hasAttribute('data-disabled')).toBe(true);
    expect(retract.getAttribute('aria-disabled')).toBe('true');
    // still part of the roving order so it is discoverable
    expect(retract.hasAttribute('data-focusable')).toBe(true);
    expect(retract.getAttribute('tabindex')).toBe('-1');
  });

  it('drops a disabled instrument from the roving order when not focusable', () => {
    render(<Strip retract={{ disabled: true, focusableWhenDisabled: false }} />);
    const retract = screen.getByRole('button', { name: 'Retract' });
    // still styled as disabled...
    expect(retract.hasAttribute('data-disabled')).toBe(true);
    // ...but excluded from arrow-key roving
    expect(retract.hasAttribute('data-focusable')).toBe(false);
  });
});
