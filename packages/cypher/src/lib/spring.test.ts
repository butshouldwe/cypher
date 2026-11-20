import { describe, expect, it } from 'vitest';
import { springCurve, springStyle } from './spring';

describe('springCurve', () => {
  it('emits a valid linear() easing that starts at 0 and ends at 1', () => {
    const { easing } = springCurve('standard');
    expect(easing).toMatch(/^linear\(0, [\d.,\s-]+1\)$/);
  });
});

describe('springStyle', () => {
  it('exposes the curve as CSS custom properties', () => {
    const style = springStyle('subtle');
    expect(style['--cy-spring-ease']).toContain('linear(');
    expect(style['--cy-spring-dur']).toMatch(/^\d+ms$/);
  });
});
