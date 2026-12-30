import { fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { InteractiveGrid } from './interactive-grid';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('paints once at rest and coalesces pointer updates without starting an idle loop', () => {
  const clearRect = vi.fn<() => void>();
  const fillRect = vi.fn<() => void>();
  const context = { clearRect, fillRect, strokeRect() {}, scale() {} };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
  vi.mocked(getContext, { partial: true }).mockReturnValue(context);
  const frame = vi.fn<typeof requestAnimationFrame>(() => 1);
  vi.stubGlobal('requestAnimationFrame', frame);
  const { container } = render(<InteractiveGrid />);
  const canvas = container.querySelector('canvas')!;
  expect(clearRect).toHaveBeenCalledTimes(1);
  expect(frame).not.toHaveBeenCalled();
  fireEvent.pointerMove(canvas, { clientX: 2, clientY: 2 });
  fireEvent.pointerMove(canvas, { clientX: 3, clientY: 4 });
  expect(frame).toHaveBeenCalledTimes(1);
  frame.mock.calls[0]![0](0);
  expect(fillRect).toHaveBeenCalled();
  expect(frame).toHaveBeenCalledTimes(1);
  fillRect.mockClear();
  fireEvent.pointerLeave(canvas);
  frame.mock.calls[1]![0](1);
  expect(clearRect).toHaveBeenCalledTimes(3);
  expect(fillRect).not.toHaveBeenCalled();
  expect(frame).toHaveBeenCalledTimes(2);
});
