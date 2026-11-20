import { describe, expect, it } from 'vitest';
import { elevation } from './elevation.variants';

describe('elevation', () => {
  it('maps every level to its named shadow utility', () => {
    expect(elevation({ level: 'rest' })).toContain('shadow-rest');
    expect(elevation({ level: 'raised' })).toContain('shadow-raised');
    expect(elevation({ level: 'overlay' })).toContain('shadow-overlay');
    expect(elevation({ level: 'popover' })).toContain('shadow-popover');
    expect(elevation({ level: 'toast' })).toContain('shadow-toast');
  });

  it('defaults to rest', () => {
    expect(elevation()).toContain('shadow-rest');
  });

  it('interactive lifts on hover and respects reduced motion', () => {
    const classes = elevation({ interactive: true });
    expect(classes).toContain('hover:shadow-raised');
    expect(classes).toContain('motion-reduce:transition-none');
  });
});
