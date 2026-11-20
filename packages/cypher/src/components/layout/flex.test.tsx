import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Flex } from './flex';

describe('Flex', () => {
  it('renders with token-resolved classes', () => {
    const html = renderToStaticMarkup(<Flex justify="between">x</Flex>);
    expect(html).toContain('justify-between');
  });
  it('merges custom classes', () => {
    expect(renderToStaticMarkup(<Flex className="custom">x</Flex>)).toContain('custom');
  });
});
