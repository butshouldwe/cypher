import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Root } from './Root';
import { Caption } from './Caption';
import type { ArgusBaseItem } from '../types';

describe('Caption', () => {
  it('renders the active item caption', () => {
    const items: ArgusBaseItem[] = [
      { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A', caption: 'A caption' },
    ];
    render(
      <Root items={items} defaultOpen>
        <Caption />
      </Root>,
    );
    expect(screen.getByText('A caption')).not.toBeNull();
  });

  it('renders null when the active item has no caption', () => {
    const items: ArgusBaseItem[] = [{ id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' }];
    const { container } = render(
      <Root items={items} defaultOpen>
        <Caption />
      </Root>,
    );
    expect(container.querySelector('[data-argus-base-caption]')).toBeNull();
  });
});
