import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Callout } from './callout';

describe('Callout', () => {
  it('renders the question in the logo voice with body copy', () => {
    const { container } = render(<Callout question="But should we?">Probably not yet.</Callout>);
    expect(screen.getByText('But should we?')).toBeDefined();
    expect(screen.getByText('Probably not yet.')).toBeDefined();
    expect(container.innerHTML).toContain('cy-logo-font');
  });

  it('hides both decorative ? marks from assistive tech', () => {
    const { container } = render(<Callout question="But should we?" />);
    const marks = container.querySelectorAll('span[aria-hidden="true"]');
    // The bleeding echo and the crisp hero mark, both the brand ? glyph.
    expect(marks.length).toBe(2);
    marks.forEach((mark) => expect(mark.textContent).toBe('?'));
  });

  it('keeps the question itself out of the decorative aria-hidden subtree', () => {
    render(<Callout question="But should we ship it?" />);
    // The ? glyphs are hidden, but the question must stay exposed to AT.
    expect(screen.getByText('But should we ship it?').closest('[aria-hidden="true"]')).toBeNull();
  });

  it('omits the body slot when no children are given', () => {
    const { container } = render(<Callout question="But should we?" />);
    // content wrapper holds the hero mark + question only; no body div appended.
    expect(container.querySelector('aside > div')?.children.length).toBe(2);
  });

  it('appends the body slot when children are given', () => {
    const { container } = render(<Callout question="But should we?">Probably not yet.</Callout>);
    // mark + question + body.
    expect(container.querySelector('aside > div')?.children.length).toBe(3);
  });

  it('renders as an aside element and forwards the ref to it', () => {
    const ref = createRef<HTMLElement>();
    render(<Callout ref={ref} question="But should we?" />);
    expect(ref.current?.tagName).toBe('ASIDE');
  });

  it('merges className and spreads native aside props', () => {
    const { container } = render(
      <Callout question="But should we?" className="ring-2" id="cta" data-testid="callout" />,
    );
    const aside = container.querySelector('aside');
    expect(aside?.classList.contains('ring-2')).toBe(true);
    expect(aside?.id).toBe('cta');
    expect(aside?.getAttribute('data-testid')).toBe('callout');
  });

  it('defaults to the curious tone', () => {
    const { container } = render(<Callout question="But should we?" />);
    expect(container.querySelector('aside')?.className).toContain('accent-soft');
  });

  it('recolors the surface per tone', () => {
    const { container: caution } = render(<Callout tone="caution" question="But should we?" />);
    expect(caution.querySelector('aside')?.className).toContain('flag');
    expect(caution.querySelector('aside')?.className).not.toContain('accent-soft');

    const { container: affirm } = render(<Callout tone="affirm" question="But should we?" />);
    expect(affirm.querySelector('aside')?.className).toContain('affirm');

    const { container: quiet } = render(<Callout tone="quiet" question="But should we?" />);
    expect(quiet.querySelector('aside')?.className).toContain('bg-paper');
  });
});
