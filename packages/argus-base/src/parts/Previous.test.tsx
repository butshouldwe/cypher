import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Root } from './Root';
import { Previous } from './Previous';
import { Next } from './Next';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B' },
];

describe('Previous/Next', () => {
  it('are never disabled when loop is true (the default)', () => {
    render(
      <Root items={items} defaultOpen>
        <Previous />
        <Next />
      </Root>,
    );
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('disable at bounds when loop is false', () => {
    render(
      <Root items={items} defaultOpen loop={false}>
        <Previous />
        <Next />
      </Root>,
    );
    // activeIndex starts at 0 — the first item.
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });
});
