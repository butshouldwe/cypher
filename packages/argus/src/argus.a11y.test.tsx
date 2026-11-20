import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { Root } from './parts/root';
import { Portal } from './parts/portal';
import { Viewer } from './parts/viewer';
import { Media } from './parts/media';
import { Caption } from './parts/caption';
import { Previous } from './parts/previous';
import { Next } from './parts/next';
import { Close } from './parts/close';
import type { ArgusItem } from './types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A', caption: 'A caption' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
];

describe('a11y', () => {
  it('an open viewer composition has no axe violations', async () => {
    const { container } = render(
      <Root items={items} defaultOpen="a">
        <Portal>
          <Viewer>
            <Media />
            <Caption />
            <Previous />
            <Next />
            <Close />
          </Viewer>
        </Portal>
      </Root>,
    );
    const results = await axe(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });
});
