import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Root } from './root';
import { Trigger } from './trigger';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
];

describe('Trigger', () => {
  it('renders a default accessible button', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a">Open A</Trigger>
      </Root>,
    );
    const button = screen.getByRole('button', { name: 'Open A' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('data-argus-trigger')).toBe('a');
  });

  it('render prop swaps the element while keeping click -> open behavior', () => {
    render(
      <Root items={items} urlParam="media">
        <Trigger itemId="a" render={<a href="#" />}>
          Open A
        </Trigger>
      </Root>,
    );
    const anchor = screen.getByRole('link', { name: 'Open A' });
    expect(anchor.tagName).toBe('A');
    fireEvent.click(anchor);
    expect(new URLSearchParams(window.location.search).get('media')).toBe('a');
  });

  it('composes with a consumer onClick', () => {
    let fired = false;
    render(
      <Root items={items} urlParam="media2">
        <Trigger itemId="b" onClick={() => (fired = true)}>
          Open B
        </Trigger>
      </Root>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open B' }));
    expect(fired).toBe(true);
    expect(new URLSearchParams(window.location.search).get('media2')).toBe('b');
  });

  it('a consumer preventDefault suppresses the open', () => {
    const onOpenChange = () => {
      throw new Error('should not open');
    };
    render(
      <Root items={items} onOpenChange={onOpenChange}>
        <Trigger itemId="a" onClick={(event) => event.preventDefault()}>
          Open A
        </Trigger>
      </Root>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open A' }));
  });

  it('stamps data-selected only on the active trigger', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Trigger itemId="a">A</Trigger>
        <Trigger itemId="b">B</Trigger>
      </Root>,
    );
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('data-selected')).toBe('');
    expect(screen.getByRole('button', { name: 'B' }).getAttribute('data-selected')).toBeNull();
  });

  it('applies className to the default element', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a" className="mine">
          Open A
        </Trigger>
      </Root>,
    );
    const button = screen.getByRole('button', { name: 'Open A' });
    expect(button.className.split(' ')).toContain('mine');
  });

  it('merges className with a render element that carries its own className', () => {
    render(
      <Root items={items}>
        <Trigger itemId="a" className="mine" render={<a href="#" className="theirs" />}>
          Open A
        </Trigger>
      </Root>,
    );
    const anchor = screen.getByRole('link', { name: 'Open A' });
    const classes = anchor.className.split(' ');
    expect(classes).toContain('mine');
    expect(classes).toContain('theirs');
  });
});
