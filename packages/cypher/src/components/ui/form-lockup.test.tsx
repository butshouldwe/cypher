import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { composeStories } from '@storybook/react';
import * as stories from './form-lockup.stories';

const { FullBookingForm } = composeStories(stories);

describe('Complex/Form booking form', () => {
  it('reports no errors before the first submit', () => {
    render(<FullBookingForm />);
    expect(screen.queryByText('Required.')).toBeNull();
  });

  it('surfaces errors and moves focus to the first invalid control on submit', () => {
    const { container } = render(<FullBookingForm />);
    const form = container.querySelector('form');
    expect(form).not.toBeNull();

    fireEvent.submit(form!);

    // Required fields announce their message through a role="alert" region.
    expect(screen.getAllByText('Required.').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);

    // Focus lands on the first invalid field instead of a silent no-op, and
    // that field carries the programmatic invalid/required state.
    const nameInput = screen.getByLabelText(/your name/i);
    expect(document.activeElement).toBe(nameInput);
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    expect(nameInput.getAttribute('aria-required')).toBe('true');
  });

  it('orchestrates the bare terms checkbox into an announced, associated field', () => {
    const { container } = render(<FullBookingForm />);
    fireEvent.submit(container.querySelector('form')!);

    const termsError = screen.getByText(/you must agree to the terms/i);
    expect(termsError.getAttribute('role')).toBe('alert');

    const termsBox = screen.getByRole('checkbox', { name: /i agree these are the terms/i });
    expect(termsBox.getAttribute('aria-invalid')).toBe('true');
    expect(termsBox.getAttribute('aria-describedby')).toBe(termsError.id);
  });
});
