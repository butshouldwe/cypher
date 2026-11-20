import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Cluster } from './cluster';

describe('Cluster', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Cluster>x</Cluster>);
    expect(html).toContain('justify-between');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Cluster className="custom">x</Cluster>)).toContain('custom');
  });
});
