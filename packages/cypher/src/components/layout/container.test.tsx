import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Container } from './container';

describe('Container', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Container>x</Container>);
    expect(html).toContain('max-w-[var(--cy-page-max)]');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Container className="custom">x</Container>)).toContain('custom');
  });
});
