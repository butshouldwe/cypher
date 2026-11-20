import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DecryptedText } from './decrypted-text';

describe('DecryptedText', () => {
  it('syncs the hover display when text changes', () => {
    const { container, rerender } = render(<DecryptedText text="first" trigger="hover" />);
    rerender(<DecryptedText text="latest" trigger="hover" />);
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('latest');
  });

  it('owns one hover timer and cancels it on prop change and unmount', () => {
    vi.useFakeTimers();
    try {
      const { container, rerender, unmount } = render(
        <DecryptedText text="first" trigger="hover" />,
      );
      const root = container.firstElementChild as HTMLElement;
      fireEvent.mouseEnter(root);
      fireEvent.mouseEnter(root);
      expect(vi.getTimerCount()).toBe(1);

      rerender(<DecryptedText text="latest" trigger="hover" />);
      expect(vi.getTimerCount()).toBe(0);
      fireEvent.mouseEnter(root);
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
