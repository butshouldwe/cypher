import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Stack } from './stack';

describe('Stack', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Stack>x</Stack>);
    expect(html).toContain('gap-[var(--cy-stack)]');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Stack className="custom">x</Stack>)).toContain('custom');
  });
});
