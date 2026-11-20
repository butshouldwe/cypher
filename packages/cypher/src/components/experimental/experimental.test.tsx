import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComparisonBout } from './comparison-bout';
import { PriceAnatomy } from './price-anatomy';
import { ReviewScorecard } from './review-scorecard';
import { StayCard } from './stay-card';
import { ValueVerdict } from './value-verdict';
import { DealBadge } from './deal-badge';

const usd = (amount: number) => ({ amount, currencyPrefix: '$' });

describe('PriceAnatomy', () => {
  it('sums base + taxes + property fees into the all-in total', () => {
    render(<PriceAnatomy base={usd(428)} taxes={usd(62)} propertyFees={usd(30)} />);
    expect(screen.getByText('$520')).toBeDefined();
    expect(screen.getByText(/property fee/i)).toBeDefined();
  });
});

describe('ReviewScorecard', () => {
  it('exposes each dimension as its own meter', () => {
    render(
      <ReviewScorecard
        totalReviews={100}
        scores={[
          { scoreType: 'OVERALL', score: 8.9 },
          { scoreType: 'VALUE', score: 7.4 },
        ]}
      />,
    );
    expect(screen.getByRole('meter', { name: /VALUE 7.4/ })).toBeDefined();
  });
});

describe('ValueVerdict', () => {
  it('says book when the current price is below its band', () => {
    render(<ValueVerdict trail={[300, 290, 280, 270, 260, 250, 240, 200]} />);
    expect(screen.getByText(/good time to book/i)).toBeDefined();
  });
});

describe('DealBadge', () => {
  it('explains the Express tradeoff', () => {
    render(<DealBadge dealType="EXPRESS" savings={38} explain />);
    expect(screen.getByText(/named only after you pay/i)).toBeDefined();
  });
});

describe('ComparisonBout', () => {
  const contenders = [
    {
      propertyId: 1,
      name: 'The Archive',
      price: 180,
      currencyPrefix: '$',
      scores: [
        { scoreType: 'OVERALL', score: 9.1 },
        { scoreType: 'VALUE', score: 8.8 },
      ],
    },
    {
      propertyId: 2,
      name: 'The Annex',
      price: 220,
      currencyPrefix: '$',
      scores: [
        { scoreType: 'OVERALL', score: 8.2 },
        { scoreType: 'VALUE', score: 7.9 },
      ],
    },
  ];

  it('scores every round and crowns the champ, no dark-pattern recommended', () => {
    render(<ComparisonBout contenders={contenders} />);
    expect(screen.getByText(/takes the bout/)).toBeDefined();
    expect(screen.getByText('The Archive').className).toContain('text-accent');
    expect(screen.queryByText(/recommended/i)).toBeNull();
  });

  it('removes a contender through its named control', () => {
    const onRemove = vi.fn<(id: number) => void>();
    render(<ComparisonBout contenders={contenders} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove The Annex' }));
    expect(onRemove).toHaveBeenCalledWith(2);
  });
});

describe('StayCard', () => {
  const props = {
    name: 'The Archive',
    starRating: 4.5,
    neighborhood: 'Alfama',
    dealType: 'RETAIL' as const,
    scores: [{ scoreType: 'OVERALL', score: 9.1 }],
    totalReviews: 412,
    price: {
      base: { amount: 180, currencyPrefix: '$' },
      taxes: { amount: 22, currencyPrefix: '$' },
    },
    priceTrail: [200, 195, 190, 185, 180],
  };

  it('shows the case: name, stars, scarcity, and a compare toggle with honest state', () => {
    const onCompare = vi.fn<() => void>();
    render(<StayCard {...props} roomsLeftAtPrice={3} onCompare={onCompare} comparing={false} />);
    expect(screen.getByRole('heading', { name: 'The Archive' })).toBeDefined();
    expect(screen.getByText('3 left at this price')).toBeDefined();
    const compare = screen.getByRole('button', { name: 'compare' });
    expect(compare.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(compare);
    expect(onCompare).toHaveBeenCalled();
  });

  it('is reduced-motion safe on the hover-lift transition', () => {
    const { container } = render(<StayCard {...props} />);
    expect(container.innerHTML).toContain('motion-reduce:transition-none');
  });
});
