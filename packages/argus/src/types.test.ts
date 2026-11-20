import { describe, expect, it } from 'vitest';
import type { ArgusImageItem, ArgusItem } from './types';

describe('ArgusItem types', () => {
  it('requires alt at compile time (type-only check, no runtime assertion)', () => {
    const valid: ArgusItem = { id: 'a', src: 'a.jpg', alt: 'A' };
    expect(valid.alt).toBe('A');

    // @ts-expect-error — alt is required by design; an inaccessible item is a type error.
    const missingAlt: ArgusImageItem = { id: 'a', src: 'a.jpg' };
    expect(missingAlt).toBeDefined();
  });
});
