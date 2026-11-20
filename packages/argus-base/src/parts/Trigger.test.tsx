import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Root } from './Root';
import { Trigger } from './Trigger';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B' },
];

describe('Trigger', () => {
  it('defaults to an accessible button with aria-haspopup=dialog', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a" />
      </Root>,
    );
    const button = screen.getByRole('button');
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('render prop wraps an existing element instead of injecting a wrapper', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a" render={<img src="a-thumb.jpg" alt="A thumb" />} />
      </Root>,
    );
    const img = screen.getByRole('img', { name: 'A thumb' });
    expect(img.getAttribute('data-argus-base-trigger')).toBe('');
    expect(img.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('runs the consumer onClick first; preventDefault suppresses the internal open action', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    const handleClick = vi.fn<(event: { preventDefault: () => void }) => void>((event) =>
      event.preventDefault(),
    );
    render(
      <Root items={items} onOpenChange={onOpenChange}>
        <Trigger
          itemId="a"
          render={
            <button type="button" onClick={handleClick}>
              open
            </button>
          }
        />
      </Root>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(handleClick).toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('lets the internal open action run when the consumer does not preventDefault', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    const handleClick = vi.fn<() => void>();
    render(
      <Root items={items} onOpenChange={onOpenChange}>
        <Trigger
          itemId="a"
          render={
            <button type="button" onClick={handleClick}>
              open
            </button>
          }
        />
      </Root>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(handleClick).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('stamps no data-selected while the gallery has never been opened', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a" />
        <Trigger itemId="b" />
      </Root>,
    );
    for (const button of screen.getAllByRole('button')) {
      expect(button.hasAttribute('data-selected')).toBe(false);
    }
  });

  it('stamps data-selected on the active item only', () => {
    render(
      <Root items={items} defaultOpen>
        <Trigger itemId="a" />
        <Trigger itemId="b" />
      </Root>,
    );
    const [first, second] = screen.getAllByRole('button');
    expect(first?.getAttribute('data-selected')).toBe('');
    expect(second?.hasAttribute('data-selected')).toBe(false);
  });
});
