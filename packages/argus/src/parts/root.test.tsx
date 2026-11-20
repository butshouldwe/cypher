import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import * as Argus from '../index';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
  { id: 'c', src: 'c.jpg', alt: 'Item C' },
];

const Gallery = (props: Partial<ComponentProps<typeof Argus.Root>> = {}) => (
  <Argus.Root items={items} {...props}>
    {items.map((item) => (
      <Argus.Trigger key={item.id} itemId={item.id}>
        {item.alt}
      </Argus.Trigger>
    ))}
    <Argus.Portal>
      <Argus.Viewer>
        <Argus.Media />
        <Argus.Previous />
        <Argus.Next />
        <Argus.Close />
      </Argus.Viewer>
    </Argus.Portal>
  </Argus.Root>
);

describe('Root — uncontrolled', () => {
  it('opens via trigger click', () => {
    render(<Gallery />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Item A' }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByAltText('Item A')).toBeDefined();
  });

  it('honors defaultOpen', () => {
    render(<Gallery defaultOpen="b" />);
    expect(screen.getByAltText('Item B')).toBeDefined();
  });

  it('renders empty items without crashing', () => {
    render(
      <Argus.Root items={[]}>
        <span>no items</span>
      </Argus.Root>,
    );
    expect(screen.getByText('no items')).toBeDefined();
  });
});

describe('Root — controlled', () => {
  it('the open prop drives state; internal clicks call onOpenChange but do not self-open', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Gallery open={null} onOpenChange={onOpenChange} />);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Item A' }));
    expect(onOpenChange).toHaveBeenCalledWith('a');
    // controlled: clicking alone must not open the dialog
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<Gallery open="a" onOpenChange={onOpenChange} />);
    expect(screen.getByRole('dialog')).toBeDefined();
  });
});

describe('Root — loop', () => {
  it('wraps from the last item to the first when loop is true (default)', () => {
    render(<Gallery defaultOpen="c" />);
    expect(screen.getByAltText('Item C')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(screen.getByAltText('Item A')).toBeDefined();
  });

  it('clamps and disables Previous at index 0 when loop is false', () => {
    render(<Gallery defaultOpen="a" loop={false} />);
    expect(
      (screen.getByRole('button', { name: 'Previous item' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
