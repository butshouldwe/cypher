import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollArea } from './scroll-area';

describe('ScrollArea', () => {
  it('renders content inside the viewport', () => {
    render(<ScrollArea className="h-24">content</ScrollArea>);
    expect(screen.getByText('content')).toBeDefined();
  });
});
