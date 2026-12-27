import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Text } from './text';

describe('Text', () => {
  it('resolves every role from the theme type scale', () => {
    for (const variant of [
      'display',
      'headline',
      'title',
      'body',
      'compact',
      'label',
      'annotation',
      'meta',
    ] as const) {
      const html = renderToStaticMarkup(<Text variant={variant}>x</Text>);
      expect(html).toContain(`--cy-type-${variant}-size`);
      expect(html).toContain(`--cy-type-${variant}-weight`);
      expect(html).toContain(`--cy-type-${variant}-leading`);
      expect(html).toContain(`--cy-type-${variant}-tracking`);
    }
  });

  it('R2: keeps compact prose in the body face and ink', () => {
    const { getByText } = render(<Text variant="compact">A short note</Text>);
    const classes = getByText('A short note').classList;
    expect(classes).toContain('font-body');
    expect(classes).toContain('text-ink-soft');
    for (const style of ['font-mono', 'uppercase', 'italic']) expect(classes).not.toContain(style);
  });

  it('renders the requested element and forwards refs', () => {
    const ref = createRef<HTMLHeadingElement>();
    render(
      <Text as="h1" variant="display" ref={ref}>
        butshouldwe?
      </Text>,
    );
    expect(ref.current?.tagName).toBe('H1');
  });

  it('uses full ink for neutral even on an accented annotation', () => {
    const { getByText } = render(
      <Text variant="annotation" tone="neutral">
        Draft
      </Text>,
    );
    expect(getByText('Draft').classList).toContain('text-ink');
    expect(getByText('Draft').classList).not.toContain('text-accent');
  });

  it('applies tones on top of roles', () => {
    expect(
      renderToStaticMarkup(
        <Text variant="label" tone="accent">
          x
        </Text>,
      ),
    ).toContain('text-accent');
  });
});
