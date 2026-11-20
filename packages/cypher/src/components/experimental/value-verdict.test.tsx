import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ValueVerdict } from './value-verdict';

describe('ValueVerdict', () => {
  it('treats a constant price history on both band boundaries as fair', () => {
    render(<ValueVerdict trail={[100, 100, 100, 100]} />);
    expect(screen.getByText('A fair price')).toBeDefined();
  });
});
