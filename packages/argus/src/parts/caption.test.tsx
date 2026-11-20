import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Root } from './root';
import { Caption } from './caption';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A', caption: 'A caption' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
];

describe('Caption', () => {
  it('renders the active item caption', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Caption />
      </Root>,
    );
    const caption = screen.getByText('A caption');
    expect(caption.getAttribute('data-argus-caption')).toBe('');
  });

  it('renders nothing when the active item has no caption', () => {
    const { container } = render(
      <Root items={items} defaultOpen="b">
        <Caption />
      </Root>,
    );
    expect(container.querySelector('[data-argus-caption]')).toBeNull();
  });

  it('supports className and render passthrough', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Caption className="cap" render={<p />} />
      </Root>,
    );
    const caption = screen.getByText('A caption');
    expect(caption.tagName).toBe('P');
    expect(caption.className.split(' ')).toContain('cap');
  });

  it('applies className to the default element', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Caption className="cap" />
      </Root>,
    );
    const caption = screen.getByText('A caption');
    expect(caption.className.split(' ')).toContain('cap');
  });

  it('merges className with a render element that carries its own className', () => {
    render(
      <Root items={items} defaultOpen="a">
        <Caption className="cap" render={<p className="theirs" />} />
      </Root>,
    );
    const caption = screen.getByText('A caption');
    const classes = caption.className.split(' ');
    expect(classes).toContain('cap');
    expect(classes).toContain('theirs');
  });
});
