// TODO(token): allow 16px — fixture and contract values have no semantic token equivalent.
import { createRef, type ChangeEventHandler } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './input';

describe('Input', () => {
  it('binds the live field source and forwards refs', () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(<Input ref={ref} aria-label="q" />);
    expect(container.querySelector('[data-live-bind="field"]')).not.toBeNull();
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
  it('styles the invalid state from aria-invalid', () => {
    render(<Input aria-invalid aria-label="bad" />);
    expect(screen.getByLabelText('bad').className).toContain('aria-invalid:border-flag');
  });
  it('pads for a leading icon', () => {
    render(<Input aria-label="s" icon={<svg />} />);
    expect(screen.getByLabelText('s').className).toContain('pl-10');
  });

  // iOS Safari zooms the page on focus when a field font-size is < 16px.
  it('renders text at the 16px floor so iOS does not auto-zoom on focus', () => {
    render(<Input aria-label="z" />);
    const cls = screen.getByLabelText('z').className;
    expect(cls).toContain('text-base');
    expect(cls).not.toMatch(/text-\[0\.9\d*rem\]/);
  });

  // Placeholder colour must resolve through the semantic ink token, not a raw value.
  it('colours the placeholder with the ink-faint token', () => {
    render(<Input aria-label="p" placeholder="but should we…?" />);
    expect(screen.getByLabelText('p').className).toContain('placeholder:text-ink-faint');
  });

  it('does not block mobile keyboard + autofill affordances', () => {
    render(
      <Input
        aria-label="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        enterKeyHint="search"
        autoCapitalize="none"
      />,
    );
    const el = screen.getByLabelText('email');
    expect(el.getAttribute('type')).toBe('email');
    expect(el.getAttribute('inputmode')).toBe('email');
    expect(el.getAttribute('autocomplete')).toBe('email');
    expect(el.getAttribute('enterkeyhint')).toBe('search');
    expect(el.getAttribute('autocapitalize')).toBe('none');
  });

  it('wires an error message through aria-describedby', () => {
    render(
      <>
        <Input aria-label="e" aria-invalid aria-describedby="err" />
        <p id="err">Enter a valid email address.</p>
      </>,
    );
    const el = screen.getByLabelText('e');
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.getAttribute('aria-describedby')).toBe('err');
  });

  it('reflects the disabled state', () => {
    render(<Input aria-label="d" disabled />);
    const el = screen.getByLabelText('d') as HTMLInputElement;
    expect(el.disabled).toBe(true);
    expect(el.className).toContain('disabled:opacity-45');
  });

  it('honours the controlled value + onChange contract', () => {
    const onChange = vi.fn<ChangeEventHandler<HTMLInputElement>>();
    render(<Input aria-label="c" value="hi" onChange={onChange} />);
    const el = screen.getByLabelText('c') as HTMLInputElement;
    expect(el.value).toBe('hi');
    fireEvent.change(el, { target: { value: 'hix' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
