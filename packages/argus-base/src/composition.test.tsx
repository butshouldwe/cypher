import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { Root } from './parts/Root';
import { Trigger } from './parts/Trigger';
import { Viewer } from './parts/Viewer';
import { Media } from './parts/Media';
import { Caption } from './parts/Caption';
import { Previous } from './parts/Previous';
import { Next } from './parts/Next';
import { Close } from './parts/Close';
import type { ArgusBaseItem } from './types';

const items: ArgusBaseItem[] = [
  {
    id: 'a',
    kind: 'image',
    src: 'a.jpg',
    alt: 'A cat',
    caption: 'A caption',
    thumb: 'a-thumb.jpg',
  },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B cat', thumb: 'b-thumb.jpg' },
];

describe('axe: open composition', () => {
  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <Root items={items} defaultOpen>
        {items.map((item) => (
          <Trigger
            key={item.id}
            itemId={item.id}
            render={<img src={item.thumb} alt={item.alt} />}
          />
        ))}
        <Viewer label="Photo viewer">
          <Media />
          <Caption />
          <Previous />
          <Next />
          <Close />
        </Viewer>
      </Root>,
    );

    const results = await axe(container);
    // Not `expect(results).toHaveNoViolations()`: vitest-axe@0.1.0's types augment vitest's old
    // `Vi.Assertion` namespace, which vitest 4 no longer has (it augments `@vitest/expect`'s
    // `Assertion<T>` instead) — the runtime matcher still works, but its types don't resolve
    // under this vitest version. Asserting on `violations` directly sidesteps the gap honestly
    // instead of patching vendor types or turning off typecheck to hide it.
    expect(results.violations).toEqual([]);
  });
});
