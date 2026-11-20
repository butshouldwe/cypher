import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TagInput } from './tag-input';

describe('TagInput', () => {
  it('commits Enter only after IME composition has finished', () => {
    const onChange = vi.fn<(value: string[]) => void>();
    render(<TagInput value={[]} onChange={onChange} label="Tags" />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.change(input, { target: { value: '日本' } });

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter', isComposing: false, keyCode: 229, which: 229 });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter', isComposing: false, keyCode: 13, which: 13 });
    expect(onChange).toHaveBeenCalledWith(['日本']);
  });
});
