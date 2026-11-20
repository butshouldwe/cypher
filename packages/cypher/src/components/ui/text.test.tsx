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
      'label',
      'annotation',
      'meta',
    ] as const) {
      const html = renderToStaticMarkup(<Text variant={variant}>x</Text>);
      expect(html).toContain(`--cy-type-${variant}-size`);
      expect(html).toContain(`--cy-type-${variant}-weight`);
    }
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
