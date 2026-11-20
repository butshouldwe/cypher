import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Kbd } from './kbd';

describe('Kbd', () => {
  it('renders a single keycap', () => {
    expect(renderToStaticMarkup(<Kbd>Esc</Kbd>)).toContain('<kbd');
  });
  it('renders combos with separators', () => {
    const html = renderToStaticMarkup(<Kbd combo={['⌘', 'K']} />);
    expect(html).toContain('⌘');
    expect(html).toContain('K');
    expect(html).toContain('+');
  });
});
