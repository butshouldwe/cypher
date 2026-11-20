import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Divided } from './divided';

describe('Divided', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Divided>x</Divided>);
    expect(html).toContain('divide-line');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Divided className="custom">x</Divided>)).toContain('custom');
  });
});
