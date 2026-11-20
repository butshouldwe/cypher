import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextMenu } from './context-menu';

describe('ContextMenu', () => {
  it('opens on contextmenu with menu semantics', async () => {
    render(
      <ContextMenu items={[{ label: 'Annotate' }]}>
        <div>surface</div>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('surface'));
    expect(await screen.findByRole('menuitem', { name: 'Annotate' })).toBeDefined();
  });

  it('fires onSelect when an item is chosen', async () => {
    const onSelect = vi.fn<() => void>();
    render(
      <ContextMenu items={[{ label: 'Annotate', onSelect }]}>
        <div>surface</div>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('surface'));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Annotate' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('dismisses on Escape', async () => {
    render(
      <ContextMenu items={[{ label: 'Annotate' }]}>
        <div>surface</div>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('surface'));
    const item = await screen.findByRole('menuitem', { name: 'Annotate' });
    fireEvent.keyDown(item, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Annotate' })).toBeNull());
  });

  it('opens without menu items when the items list is empty', async () => {
    render(
      <ContextMenu items={[]}>
        <div>surface</div>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('surface'));
    expect(await screen.findByRole('menu')).toBeDefined();
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });
});
