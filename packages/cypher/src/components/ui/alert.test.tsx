import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './alert';

const cases = [
  { tone: 'neutral', role: 'status', word: 'Update', mark: 'text-ink' },
  { tone: 'info', role: 'status', word: 'Note', mark: 'text-accent' },
  { tone: 'success', role: 'status', word: 'Success', mark: 'text-affirm' },
  { tone: 'warning', role: 'alert', word: 'Warning', mark: 'text-status-proposed' },
  { tone: 'error', role: 'alert', word: 'Error', mark: 'text-flag' },
] as const;

const root = (el: HTMLElement) => el.firstElementChild as HTMLElement;

describe('Alert', () => {
  it('maps each tone to its live-region role (assertive for error/warning, polite otherwise)', () => {
    for (const { tone, role } of cases) {
      const { getByRole, unmount } = render(<Alert tone={tone} title="t" />);
      expect(getByRole(role)).toBeDefined();
      unmount();
    }
  });

  describe('never colour alone (WCAG 1.4.1)', () => {
    it('names the severity in words, so the mark colour is never the only signal', () => {
      for (const { tone, word } of cases) {
        const { container, unmount } = render(<Alert tone={tone} title="Headline" />);
        expect(container.querySelector('.sr-only')?.textContent?.trim()).toBe(`${word}:`);
        unmount();
      }
    });

    it('draws a decorative severity mark whose shape differs per tone', () => {
      const shapes = cases.map(({ tone }) => {
        const { container, unmount } = render(<Alert tone={tone} title="t" />);
        const mark = container.querySelector('svg[aria-hidden="true"]') as SVGElement | null;
        expect(mark).not.toBeNull();
        const geometry = mark!.innerHTML;
        unmount();
        return geometry;
      });
      // Square, circle, check, triangle, octagon.
      expect(new Set(shapes).size).toBe(cases.length);
    });

    it('tints the mark from the tone token, so it re-pigments per theme', () => {
      for (const { tone, mark } of cases) {
        const { container, unmount } = render(<Alert tone={tone} title="t" />);
        const svg = container.querySelector('svg[aria-hidden="true"]') as SVGElement;
        expect(svg.getAttribute('class')).toContain(mark);
        unmount();
      }
    });
  });

  it.each([
    ['info', 'accent'],
    ['success', 'affirm'],
    ['error', 'flag'],
  ] as const)('renders %s exactly like %s', (alias, tone) => {
    const { container, rerender } = render(<Alert title="Review" tone={alias} />);
    const original = container.innerHTML;
    rerender(<Alert title="Review" tone={tone} />);
    expect(container.innerHTML).toBe(original);
  });

  it('defaults to the info tone', () => {
    render(<Alert title="t" />);
    const region = screen.getByRole('status');
    expect(region.textContent).toContain('Note:');
    expect(region.querySelector('svg[aria-hidden="true"]')?.getAttribute('class')).toContain(
      'text-accent',
    );
  });

  it('renders the title and optional body', () => {
    render(
      <Alert tone="error" title="Red flag.">
        The benchmark is stale.
      </Alert>,
    );
    expect(screen.getByText('Red flag.')).toBeDefined();
    expect(screen.getByText('The benchmark is stale.')).toBeDefined();
  });

  describe('dismissible', () => {
    it('renders no control by default', () => {
      const { container } = render(<Alert title="t" />);
      expect(container.querySelector('button')).toBeNull();
    });

    it('exposes a labelled dismiss control and fires onDismiss', () => {
      const onDismiss = vi.fn<() => void>();
      render(<Alert tone="warning" title="t" onDismiss={onDismiss} />);
      const button = screen.getByRole('button', { name: 'Dismiss' });
      fireEvent.click(button);
      expect(onDismiss).toHaveBeenCalledOnce();
    });

    it('honours a custom dismiss label', () => {
      render(
        <Alert title="t" onDismiss={() => {}} dismissLabel="Dismiss stale-benchmark notice" />,
      );
      expect(screen.getByRole('button', { name: 'Dismiss stale-benchmark notice' })).toBeDefined();
    });

    it('floors the dismiss control to the touch target on coarse pointers', () => {
      render(<Alert title="t" onDismiss={() => {}} />);
      expect(screen.getByRole('button', { name: 'Dismiss' }).className).toContain(
        'pointer-coarse:size-[var(--cy-target-min)]',
      );
    });
  });

  it('forwards ref and passes through className and DOM props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Alert ref={ref} tone="success" title="t" className="custom" data-testid="x" />,
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(root(container).className).toContain('custom');
    expect(screen.getByRole('status').getAttribute('data-testid')).toBe('x');
  });
});
