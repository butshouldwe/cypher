import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Inline } from './inline';

describe('Inline', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Inline>x</Inline>);
    expect(html).toContain('flex-wrap');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Inline className="custom">x</Inline>)).toContain('custom');
  });
});
