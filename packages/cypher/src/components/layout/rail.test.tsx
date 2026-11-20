import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rail } from './rail';

describe('Rail', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Rail>x</Rail>);
    expect(html).toContain('sticky');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Rail className="custom">x</Rail>)).toContain('custom');
  });
});
