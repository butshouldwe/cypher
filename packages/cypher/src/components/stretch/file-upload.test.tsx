import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileUpload } from './file-upload';

describe('FileUpload', () => {
  it('applies the same accept and single-file policy to drop and browse selections', () => {
    const onFiles = vi.fn<(files: File[]) => void>();
    const text = new File(['notes'], 'notes.txt', { type: 'text/plain' });
    const png = new File(['png'], 'diagram.png', { type: 'image/png' });
    const jpeg = new File(['jpeg'], 'photo.jpg', { type: 'image/jpeg' });
    const selection = [text, png, jpeg];
    render(<FileUpload onFiles={onFiles} accept="image/*" multiple={false} />);

    fireEvent.drop(screen.getByRole('button'), { dataTransfer: { files: selection } });
    fireEvent.change(screen.getByLabelText('Choose files'), { target: { files: selection } });

    expect(onFiles).toHaveBeenNthCalledWith(1, [png]);
    expect(onFiles).toHaveBeenNthCalledWith(2, [png]);
  });
});
