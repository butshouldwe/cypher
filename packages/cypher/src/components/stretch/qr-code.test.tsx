import { render, screen, waitFor } from '@testing-library/react';
import { toCanvas } from 'qrcode';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QRCode } from './qr-code';

vi.mock('qrcode', () => ({ toCanvas: vi.fn<typeof toCanvas>() }));

const toCanvasMock = vi.mocked(toCanvas);

describe('QRCode', () => {
  beforeEach(() => {
    toCanvasMock.mockReset();
  });

  it('retries encoding when the input changes after a failure', async () => {
    toCanvasMock.mockRejectedValueOnce(new Error('unencodable')).mockResolvedValueOnce(undefined);

    const { rerender } = render(<QRCode value="value-a" />);
    expect(await screen.findByText('⚑ unencodable')).toBeDefined();

    rerender(<QRCode value="value-b" />);

    await waitFor(() => expect(toCanvasMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('img', { name: 'QR code: value-b' })).toBeDefined();
  });
});
