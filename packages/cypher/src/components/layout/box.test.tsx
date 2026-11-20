import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Box } from './box';

describe('Box', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(
      <Box surface="raised" bordered>
        x
      </Box>,
    );
    expect(html).toContain('bg-paper-raised');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Box className="custom">x</Box>)).toContain('custom');
  });
});
