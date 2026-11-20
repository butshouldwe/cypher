import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AspectRatio } from './aspect-ratio';

describe('AspectRatio', () => {
  it('applies ratio variants and custom ratios', () => {
    expect(renderToStaticMarkup(<AspectRatio ratio="square">x</AspectRatio>)).toContain(
      'aspect-square',
    );
    expect(renderToStaticMarkup(<AspectRatio custom={21 / 9}>x</AspectRatio>)).toContain(
      'aspect-ratio',
    );
  });
});
