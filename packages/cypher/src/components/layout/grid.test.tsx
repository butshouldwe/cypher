import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Grid } from './grid';

describe('Grid', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Grid>x</Grid>);
    expect(html).toContain('auto-fit');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Grid className="custom">x</Grid>)).toContain('custom');
  });
});
