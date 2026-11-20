import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Center } from './center';

describe('Center', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Center>x</Center>);
    expect(html).toContain('place-items-center');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Center className="custom">x</Center>)).toContain('custom');
  });
});
