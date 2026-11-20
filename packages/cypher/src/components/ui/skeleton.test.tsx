import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('is decorative and reduced-motion safe', () => {
    const html = renderToStaticMarkup(<Skeleton />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('motion-reduce:animate-none');
  });
  it('renders shapes', () => {
    expect(renderToStaticMarkup(<Skeleton shape="circle" />)).toContain('rounded-full');
  });
});
