import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Frame } from './frame';

describe('Frame', () => {
  it('renders the plate chrome with figure, caption, and corner', () => {
    const html = renderToStaticMarkup(
      <Frame figure="Fig. 01" caption="how a claim earns a yes" corner="Plate 001">
        x
      </Frame>,
    );
    expect(html).toContain('Fig. 01');
    expect(html).toContain('how a claim earns a yes');
    expect(html).toContain('Plate 001');
    expect(html).toContain('figcaption');
  });
  it('omits the caption bar when no caption props are given', () => {
    expect(renderToStaticMarkup(<Frame>x</Frame>)).not.toContain('figcaption');
  });
});
