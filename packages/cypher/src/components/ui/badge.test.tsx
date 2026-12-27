import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, type ComponentProps } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { chartColor } from '../charts/chart-color-scale';
import { Badge, type BadgeProps } from './badge';

const root = (el: HTMLElement) => el.firstElementChild as HTMLElement;

describe('Badge', () => {
  it('R2: requires a label and a single non-repeating category', () => {
    type Props = ComponentProps<typeof Badge>;
    expectTypeOf<Props['series']>().toEqualTypeOf<0 | 1 | 2 | 3 | 4 | undefined>();
    expectTypeOf<{ series: 0 }>().not.toExtend<Props>();
    expectTypeOf<{ series: 0; children: null }>().not.toExtend<Props>();
    expectTypeOf<{ series: 0; children: [] }>().not.toExtend<Props>();
    expectTypeOf<{ series: 5; children: string }>().not.toExtend<Props>();
  });

  it('R2: accepts props from wrappers that extend BadgeProps', () => {
    interface Wrapped extends BadgeProps {
      trackingId: string;
    }
    const props: Wrapped = { trackingId: 'review', tone: 'affirm' };
    const element = <Badge {...props}>Accepted</Badge>;
    expect(element.props.tone).toBe('affirm');
  });

  it('R2: accepts mixed text and numbers as a category label', () => {
    const n = 2;
    render(<Badge series={0}>Team {n}</Badge>);
    expect(screen.getByText('Team 2')).toBeDefined();
  });

  it.each([0, 1, 2, 3, 4] as const)('R2: matches chart series %i without cycling', (series) => {
    const { container } = render(
      <Badge series={series} dot>
        Design
      </Badge>,
    );
    expect(root(container).className).toContain(`[--badge-series:${chartColor(series)}]`);
    expect(root(container).hasAttribute('series')).toBe(false);
    expect(screen.getByText('Design')).toBeDefined();
  });

  it('R2: uses the category rather than a status if both reach it from JavaScript', () => {
    const props = { series: 0, tone: 'warning' } as const;
    // @ts-expect-error Categories and statuses are mutually exclusive.
    const { container } = render(<Badge {...props}>Design</Badge>);
    expect(root(container).className).toContain(chartColor(0));
    expect(root(container).className).not.toContain('--cy-status-proposed');
  });

  describe('tones resolve from semantic --cy-* tokens', () => {
    it('soft tones deepen their own hue toward ink', () => {
      const { container: a } = render(<Badge tone="accent">x</Badge>);
      expect(root(a).className).toContain('var(--cy-accent)');
      expect(root(a).className).toContain('bg-accent-soft');

      const { container: af } = render(<Badge tone="affirm">x</Badge>);
      expect(root(af).className).toContain('var(--cy-affirm)');

      const { container: w } = render(<Badge tone="warning">x</Badge>);
      // warning has no dedicated hue token; it borrows the amber status-proposed.
      expect(root(w).className).toContain('var(--cy-status-proposed)');
      expect(root(w).className).toContain('bg-status-proposed/15');

      const { container: f } = render(<Badge tone="flag">x</Badge>);
      expect(root(f).className).toContain('var(--cy-flag)');
      expect(root(f).className).toContain('bg-flag/15');
    });

    it('neutral stays a quiet paper chip', () => {
      const { container } = render(<Badge>x</Badge>);
      expect(root(container).className).toContain('bg-paper-raised');
      expect(root(container).className).toContain('text-ink-muted');
    });
  });

  describe('variants trade fill for air', () => {
    it('solid fills with the hue and inks with on-accent', () => {
      const { container } = render(
        <Badge tone="accent" variant="solid">
          x
        </Badge>,
      );
      expect(root(container).className).toContain('bg-accent');
      expect(root(container).className).toContain('text-on-accent');
    });
    it('outline draws a hue edge over a transparent field', () => {
      const { container } = render(
        <Badge tone="flag" variant="outline">
          x
        </Badge>,
      );
      expect(root(container).className).toContain('border-flag');
      expect(root(container).className).toContain('bg-transparent');
    });
  });

  describe('never color alone (WCAG 1.4.1)', () => {
    it('always renders the text label as the accessible signal', () => {
      render(<Badge tone="flag">rejected</Badge>);
      expect(screen.getByText('rejected')).toBeDefined();
    });
    it('hides the decorative status dot from assistive tech', () => {
      const { container } = render(
        <Badge tone="affirm" dot>
          accepted
        </Badge>,
      );
      const dot = container.querySelector('span[aria-hidden="true"]');
      expect(dot).not.toBeNull();
      expect(dot?.className).toContain('rounded-full');
    });
  });

  describe('slots', () => {
    it('renders a leading icon inside a decorative wrapper', () => {
      const { container } = render(<Badge icon={<svg data-testid="glyph" />}>x</Badge>);
      const glyph = container.querySelector('[data-testid="glyph"]');
      expect(glyph).not.toBeNull();
      expect(glyph?.parentElement?.getAttribute('aria-hidden')).toBe('true');
    });
    it('renders a trailing tabular count, including zero', () => {
      render(
        <Badge tone="accent" count={12}>
          open
        </Badge>,
      );
      const count = screen.getByText('12');
      expect(count.className).toContain('tabular-nums');

      render(<Badge count={0}>none</Badge>);
      expect(screen.getByText('0')).toBeDefined();
    });
  });

  describe('removable chip', () => {
    it('exposes an accessible dismiss button and fires onDismiss', () => {
      const onDismiss = vi.fn<() => void>();
      render(
        <Badge tone="accent" onDismiss={onDismiss}>
          filter
        </Badge>,
      );
      const button = screen.getByRole('button', { name: 'Remove' });
      fireEvent.click(button);
      expect(onDismiss).toHaveBeenCalledOnce();
    });
    it('honors a custom dismiss label', () => {
      render(
        <Badge onDismiss={() => {}} dismissLabel="Remove draft filter">
          draft
        </Badge>,
      );
      expect(screen.getByRole('button', { name: 'Remove draft filter' })).toBeDefined();
    });
    it('renders no control and no target floor when not removable', () => {
      const { container } = render(<Badge tone="accent">static</Badge>);
      expect(container.querySelector('button')).toBeNull();
      expect(root(container).className).not.toContain('min-h-[var(--cy-target-min)]');
    });
    it('floors the chip to the touch target on coarse pointers when removable', () => {
      const { container } = render(<Badge onDismiss={() => {}}>x</Badge>);
      expect(root(container).className).toContain('pointer-coarse:min-h-[var(--cy-target-min)]');
    });
  });

  describe('edge cases', () => {
    it('renders with no children and no slots', () => {
      const { container } = render(<Badge tone="warning" />);
      expect(root(container)).not.toBeNull();
      expect(root(container).textContent).toBe('');
    });
    it('merges a caller className onto the root', () => {
      const { container } = render(<Badge className="ledger-chip">x</Badge>);
      expect(root(container).className).toContain('ledger-chip');
    });
    it('forwards the ref to the span', () => {
      const ref = createRef<HTMLSpanElement>();
      render(<Badge ref={ref}>x</Badge>);
      expect(ref.current?.tagName).toBe('SPAN');
    });
  });
});
