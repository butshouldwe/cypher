import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TruncationTooltip } from './truncation-tooltip';

const TEXT =
  'The claim survived four rounds of review before anyone thought to ask the only question that matters.';

describe('TruncationTooltip', () => {
  it('renders the clipped line with the native title fallback', () => {
    render(<TruncationTooltip text={TEXT} />);
    const line = screen.getByTitle(TEXT);
    expect(line.textContent).toContain(TEXT);
  });

  it('arms the …more chip only through the live truncation var', () => {
    render(<TruncationTooltip text={TEXT} />);
    const chip = screen.getByRole('button', { name: '…more' });
    expect(chip.className).toContain('opacity-[var(--live-truncated-x,0)]');
    expect(chip.className).toContain('pointer-events-none');
    expect(chip.className).toContain('invisible');
    expect(chip.className).toContain('[@container_style(--live-truncated-x:1)]:visible');
  });

  it('activating the chip expands to the full text and retires the clipped line', () => {
    render(<TruncationTooltip text={TEXT} />);
    fireEvent.click(screen.getByRole('button', { name: '…more' }));
    expect(screen.queryByTitle(TEXT)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(TEXT)).toBeDefined();
  });
});
