import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Bleed } from './bleed';

describe('Bleed', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Bleed>x</Bleed>);
    expect(html).toContain('var(--cy-page-inline)');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Bleed className="custom">x</Bleed>)).toContain('custom');
  });
});
