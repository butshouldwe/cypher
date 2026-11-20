import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Blockquote } from './blockquote';

describe('Blockquote', () => {
  it('renders the claim inside a figure > blockquote', () => {
    const { container } = render(<Blockquote>The claim.</Blockquote>);
    const figure = container.querySelector('figure');
    expect(figure).not.toBeNull();
    const bq = figure!.querySelector('blockquote');
    expect(bq).not.toBeNull();
    expect(within(bq!).getByText('The claim.')).toBeDefined();
  });

  it('files attribution in a figcaption', () => {
    render(<Blockquote attribution="Entry 002">The claim.</Blockquote>);
    expect(screen.getByText('Entry 002').closest('figcaption')).not.toBeNull();
  });

  it('renders the cited work in a <cite> inside the figcaption', () => {
    const { container } = render(
      <Blockquote attribution="Ada Lovelace" source="Notes on the Analytical Engine">
        The claim.
      </Blockquote>,
    );
    const cite = container.querySelector('cite');
    expect(cite).not.toBeNull();
    expect(cite!.textContent).toBe('Notes on the Analytical Engine');
    expect(cite!.closest('figcaption')).not.toBeNull();
  });

  it('sets the cite URL on the inner blockquote, not the figure', () => {
    const { container } = render(
      <Blockquote cite="https://example.org/src">The claim.</Blockquote>,
    );
    expect(container.querySelector('blockquote')?.getAttribute('cite')).toBe(
      'https://example.org/src',
    );
    expect(container.querySelector('figure')?.hasAttribute('cite')).toBe(false);
  });

  it('renders a figcaption from source alone, with no attribution', () => {
    const { container } = render(<Blockquote source="Ledger">The claim.</Blockquote>);
    expect(container.querySelector('figcaption')).not.toBeNull();
    expect(container.querySelector('cite')?.textContent).toBe('Ledger');
  });

  it('omits the figcaption when neither attribution nor source is given', () => {
    const { container } = render(<Blockquote>The claim.</Blockquote>);
    expect(container.querySelector('figcaption')).toBeNull();
  });

  it('marks the decorative quotation glyph aria-hidden', () => {
    const { container } = render(<Blockquote>The claim.</Blockquote>);
    const hidden = container.querySelector('[aria-hidden="true"]');
    expect(hidden).not.toBeNull();
    expect(hidden!.textContent).toContain('“');
  });

  it('renders every tone without dropping the claim', () => {
    for (const tone of ['ledger', 'margin', 'feature'] as const) {
      const { container, unmount } = render(<Blockquote tone={tone}>The claim.</Blockquote>);
      expect(within(container).getByText('The claim.')).toBeDefined();
      unmount();
    }
  });

  it('accepts a rich node as attribution', () => {
    render(<Blockquote attribution={<a href="/src">Source link</a>}>The claim.</Blockquote>);
    expect(screen.getByRole('link', { name: 'Source link' }).closest('figcaption')).not.toBeNull();
  });

  it('merges a caller className onto the figure and spreads props', () => {
    const { container } = render(
      <Blockquote className="mt-12" data-entry="002">
        x
      </Blockquote>,
    );
    const figure = container.querySelector('figure');
    expect(figure?.className).toContain('mt-12');
    expect(figure?.getAttribute('data-entry')).toBe('002');
  });
});
