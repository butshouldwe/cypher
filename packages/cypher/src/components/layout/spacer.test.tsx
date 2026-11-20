import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Spacer } from './spacer';

describe('Spacer', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Spacer>x</Spacer>);
    expect(html).toContain('flex-1');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Spacer className="custom">x</Spacer>)).toContain('custom');
  });
});
