import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TreeView } from './tree-view';

const nodes = [
  {
    id: 'themes',
    label: 'themes',
    children: [{ id: 'core', label: 'core' }],
  },
  { id: 'tokens', label: 'tokens' },
];

describe('TreeView', () => {
  it('expands on click and selects', () => {
    const onSelect = vi.fn<(id: string) => void>();
    render(<TreeView nodes={nodes} onSelect={onSelect} />);
    expect(screen.queryByText('core')).toBeNull();
    fireEvent.click(screen.getByRole('treeitem', { name: /themes/ }));
    expect(screen.getByText('core')).toBeDefined();
    expect(onSelect).toHaveBeenCalledWith('themes');
  });
  it('navigates with arrow keys', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /core/ }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /tokens/ }));
  });
  it('collapses with ArrowLeft', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(screen.queryByText('core')).toBeNull();
  });
  it('moves focus to the parent with ArrowLeft on a child', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /core/ }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(first);
  });
  it('expands then enters children on successive ArrowRight', () => {
    render(<TreeView nodes={nodes} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    first.focus();
    expect(screen.queryByText('core')).toBeNull();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByText('core')).toBeDefined();
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /core/ }));
  });
  it('jumps to first/last visible node with Home and End', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const core = screen.getByRole('treeitem', { name: /core/ });
    core.focus();
    fireEvent.keyDown(core, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /tokens/ }));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /themes/ }));
  });
  it('moves to the next label by type-ahead', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    first.focus();
    fireEvent.keyDown(first, { key: 't' });
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /tokens/ }));
  });
  it('sets aria-setsize and aria-posinset per sibling group', () => {
    render(<TreeView nodes={nodes} defaultExpanded={['themes']} />);
    const first = screen.getByRole('treeitem', { name: /themes/ });
    expect(first.getAttribute('aria-setsize')).toBe('2');
    expect(first.getAttribute('aria-posinset')).toBe('1');
    const child = screen.getByRole('treeitem', { name: /core/ });
    expect(child.getAttribute('aria-setsize')).toBe('1');
    expect(child.getAttribute('aria-posinset')).toBe('1');
  });
  it('renders deeply nested descendants with correct aria-level', () => {
    const deep = [
      {
        id: 'l1',
        label: 'l1',
        children: [
          {
            id: 'l2',
            label: 'l2',
            children: [{ id: 'l3', label: 'l3', children: [{ id: 'l4', label: 'l4' }] }],
          },
        ],
      },
    ];
    render(<TreeView nodes={deep} defaultExpanded={['l1', 'l2', 'l3']} />);
    const leaf = screen.getByRole('treeitem', { name: /l4/ });
    expect(leaf).toBeDefined();
    expect(leaf.getAttribute('aria-level')).toBe('4');
  });
  it('does not select or toggle a disabled node', () => {
    const onSelect = vi.fn<(id: string) => void>();
    const withDisabled = [
      { id: 'a', label: 'a', disabled: true, children: [{ id: 'b', label: 'b' }] },
      { id: 'c', label: 'c' },
    ];
    render(<TreeView nodes={withDisabled} onSelect={onSelect} />);
    const disabled = screen.getByRole('treeitem', { name: 'a' });
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByText('b')).toBeNull();
  });

  it('restores a reachable tab stop when nodes load or the remembered row disappears', () => {
    const { rerender } = render(<TreeView nodes={[]} />);
    rerender(<TreeView nodes={nodes} />);
    expect(screen.getByRole('treeitem', { name: /themes/ }).tabIndex).toBe(0);

    screen.getByRole('treeitem', { name: /tokens/ }).focus();
    rerender(<TreeView nodes={[nodes[0]!]} />);
    expect(screen.getByRole('treeitem', { name: /themes/ }).tabIndex).toBe(0);
  });

  it('namespaces row ids and keeps keyboard focus inside the active tree instance', () => {
    render(
      <>
        <TreeView nodes={nodes} />
        <TreeView nodes={nodes} />
      </>,
    );
    const trees = screen.getAllByRole('tree');
    const firstThemes = within(trees[0]!).getByRole('treeitem', { name: /themes/ });
    const secondThemes = within(trees[1]!).getByRole('treeitem', { name: /themes/ });
    const secondTokens = within(trees[1]!).getByRole('treeitem', { name: /tokens/ });

    expect(firstThemes.id).not.toBe(secondThemes.id);
    secondThemes.focus();
    fireEvent.keyDown(secondThemes, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(secondTokens);
  });
});
