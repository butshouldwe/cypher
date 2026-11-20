import { describe, expect, it } from 'vitest';
import type { ArgusBaseImageItem, ArgusBaseVideoItem } from './types';

describe('ArgusBaseItem', () => {
  it('requires alt at the type level — an inaccessible gallery is a type error', () => {
    // @ts-expect-error alt is required (PRD §5) — this must fail typecheck, not just lint
    const missingAlt: ArgusBaseImageItem = { id: '1', kind: 'image', src: 'a.jpg' };
    expect(missingAlt.id).toBe('1');
  });

  it('accepts a well-formed image item', () => {
    const item: ArgusBaseImageItem = { id: '1', kind: 'image', src: 'a.jpg', alt: 'A cat' };
    expect(item.kind).toBe('image');
  });

  it('accepts a well-formed video item', () => {
    const item: ArgusBaseVideoItem = { id: '2', kind: 'video', src: 'a.mp4', alt: 'A clip' };
    expect(item.kind).toBe('video');
  });
});
