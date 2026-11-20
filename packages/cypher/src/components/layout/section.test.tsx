import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Section } from './section';

describe('Section', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Section>x</Section>);
    expect(html).toContain('py-[var(--cy-section-block)]');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Section className="custom">x</Section>)).toContain('custom');
  });
});
