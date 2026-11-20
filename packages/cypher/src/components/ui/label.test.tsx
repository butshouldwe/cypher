import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Label } from './label';

describe('Label', () => {
  it('marks required fields with the accent asterisk', () => {
    const html = renderToStaticMarkup(<Label required>Email</Label>);
    expect(html).toContain('*');
    expect(html).toContain('aria-hidden');
  });
  it('dims when disabled', () => {
    expect(renderToStaticMarkup(<Label disabled>x</Label>)).toContain('opacity-45');
  });
});
