// TODO(token): allow 16px, 375px — fixture and contract values have no semantic token equivalent.
import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Textarea } from './textarea';

describe('Textarea', () => {
  it('binds the live field source and forwards refs', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="claim" />);
    expect(screen.getByLabelText('claim').getAttribute('data-live-bind')).toBe('field');
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  // iOS Safari zooms the page on focus whenever a field's font-size is < 16px.
  // Guard the 16px floor so the mobile regression cannot silently return.
  it('renders 16px text so iOS Safari does not auto-zoom on focus', () => {
    render(<Textarea aria-label="floor" />);
    const cls = screen.getByLabelText('floor').className;
    expect(cls).toContain('text-base');
    expect(cls).not.toContain('text-[0.95rem]');
  });

  it('resizes vertically by default and never horizontally (no 375px overflow)', () => {
    render(<Textarea aria-label="default" />);
    const cls = screen.getByLabelText('default').className;
    expect(cls).toContain('resize-y');
    // A both-axis (bare `resize`) or `resize-x` handle would let touch users
    // drag the field past the viewport; the API must never expose one.
    expect(cls).not.toMatch(/(^|\s)resize(\s|$)/);
    expect(cls).not.toContain('resize-x');
  });

  it('supports the fixed (no-resize) variant', () => {
    render(<Textarea aria-label="fixed" resize="none" />);
    expect(screen.getByLabelText('fixed').className).toContain('resize-none');
  });

  it('wires the invalid state to its error description', () => {
    render(
      <>
        <Textarea aria-label="bad" aria-invalid aria-describedby="err" />
        <p id="err">say more than vibes</p>
      </>,
    );
    const el = screen.getByLabelText('bad');
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.getAttribute('aria-describedby')).toBe('err');
    expect(el.className).toContain('aria-invalid:border-flag');
  });

  it('reflects the disabled state', () => {
    render(<Textarea aria-label="off" disabled />);
    const el = screen.getByLabelText('off') as HTMLTextAreaElement;
    expect(el.disabled).toBe(true);
    expect(el.className).toContain('disabled:opacity-45');
  });

  it('drives a controlled value through onChange', () => {
    const onChange = vi.fn<() => void>();
    render(<Textarea aria-label="ctl" value="draft" onChange={onChange} />);
    const el = screen.getByLabelText('ctl') as HTMLTextAreaElement;
    expect(el.value).toBe('draft');
    fireEvent.change(el, { target: { value: 'revised' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
