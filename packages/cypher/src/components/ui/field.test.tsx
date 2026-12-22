import { render, screen, fireEvent, renderHook, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field, useField } from './field';
import { Input } from './input';

describe('useField', () => {
  it('only reports errors after touch', () => {
    const { result } = renderHook(() => useField({ required: true }));
    expect(result.current.error).toBeNull();
    expect(result.current.valid).toBe(false);
    act(() => result.current.markTouched());
    expect(result.current.error).toBe('Required.');
    act(() => result.current.setValue('ok'));
    expect(result.current.error).toBeNull();
    expect(result.current.valid).toBe(true);
  });

  it('runs the custom validator and resets cleanly', () => {
    const { result } = renderHook(() =>
      useField({ initial: 'a', validate: (v) => (v.length < 3 ? 'Too short.' : null) }),
    );
    act(() => result.current.markTouched());
    expect(result.current.error).toBe('Too short.');
    act(() => result.current.reset());
    expect(result.current.touched).toBe(false);
    expect(result.current.value).toBe('a');
  });

  it('conveys required state to assistive tech via aria-required', () => {
    const required = renderHook(() => useField({ required: true }));
    expect(required.result.current.props['aria-required']).toBe(true);
    const optional = renderHook(() => useField());
    expect(optional.result.current.props['aria-required']).toBeUndefined();
  });
});

describe('Field', () => {
  it('labels the control and announces the error', () => {
    render(
      <Field label="Email" required error="Enter a valid email.">
        {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} />}
      </Field>,
    );
    const input = screen.getByLabelText(/Email/);
    expect(screen.getByRole('alert').textContent).toContain('Enter a valid email.');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
  });

  it('R2: keeps both description references live when an error appears', () => {
    const { rerender } = render(
      <Field label="Name" hint="As on the passport.">
        {({ id }) => <Input id={id} />}
      </Field>,
    );
    expect(screen.getByText('As on the passport.')).toBeDefined();
    rerender(
      <Field label="Name" hint="As on the passport." error="Required.">
        {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} />}
      </Field>,
    );
    const input = screen.queryByRole('textbox', { description: 'Required. As on the passport.' });
    expect(input).not.toBeNull();
    expect(input?.getAttribute('aria-describedby')).toBe(
      `${screen.getByRole('alert').id} ${screen.getByText('As on the passport.').id}`,
    );
  });

  it('wires blur-touch through field props', () => {
    function Wired() {
      const name = useField({ required: true });
      return (
        <Field label="Name" required error={name.error}>
          {({ id, describedBy }) => (
            <Input id={id} aria-describedby={describedBy} {...name.props} />
          )}
        </Field>
      );
    }
    render(<Wired />);
    const input = screen.getByLabelText(/Name/);
    fireEvent.blur(input);
    expect(screen.getByRole('alert').textContent).toContain('Required.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
