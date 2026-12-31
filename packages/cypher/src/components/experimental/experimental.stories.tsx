import type { Meta, StoryObj } from '@storybook/react';
import { ComparisonBout } from './comparison-bout';
import { DealBadge } from './deal-badge';
import { PriceAnatomy } from './price-anatomy';
import { ReviewScorecard } from './review-scorecard';
import { StayCard } from './stay-card';
import { ValueVerdict } from './value-verdict';

/** @summary Compare stays using experimental cards for prices, deals and review scores. */
const meta = {
  title: 'Experimental/Relax Booking',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const usd = (amount: number) => ({ amount, currencyPrefix: '$' });
const scores = [
  { scoreType: 'OVERALL', score: 8.9 },
  { scoreType: 'CLEANLINESS', score: 9.3 },
  { scoreType: 'LOCATION', score: 9.6 },
  { scoreType: 'SERVICE', score: 8.7 },
  { scoreType: 'VALUE', score: 7.4 },
  { scoreType: 'ROOMS', score: 8.5 },
];

export const PriceShowsItsWork: Story = {
  render: () => (
    <div className="w-80">
      <PriceAnatomy base={usd(428)} taxes={usd(62)} propertyFees={usd(30)} nights={1} />
    </div>
  ),
};

export const ReviewsAsScorecard: Story = {
  render: () => (
    <div className="w-96">
      <ReviewScorecard scores={scores} totalReviews={2841} />
    </div>
  ),
};

export const Deals: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DealBadge dealType="RETAIL" />
      <DealBadge dealType="EXPRESS" savings={38} explain />
    </div>
  ),
};

export const BookNowVerdict: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-6">
      <ValueVerdict
        trail={[238, 232, 228, 225, 219, 214, 210, 208, 205, 202, 201, 199, 200, 198]}
      />
      <ValueVerdict
        trail={[388, 395, 402, 410, 405, 418, 421, 415, 428, 424, 432, 428, 440, 428]}
      />
    </div>
  ),
};

export const TheBout: Story = {
  render: () => (
    <ComparisonBout
      className="w-[42rem]"
      contenders={[
        { propertyId: 1, name: 'The Chatwal', price: 520, currencyPrefix: '$', scores },
        {
          propertyId: 2,
          name: 'Pod Times Sq',
          price: 227,
          currencyPrefix: '$',
          scores: scores.map((s) => ({ ...s, score: s.score - 1.1 })),
        },
      ]}
    />
  ),
};

export const TheEvidencePlate: Story = {
  render: () => (
    <StayCard
      className="w-[42rem] max-w-[calc(100vw-2rem)]"
      name="The Chatwal, Midtown"
      starRating={4.5}
      neighborhood="Theater District"
      dealType="RETAIL"
      scores={scores}
      totalReviews={412}
      price={{ base: usd(428), taxes: usd(62), propertyFees: usd(30), strikethrough: usd(520) }}
      priceTrail={[520, 505, 498, 486, 472, 460, 449, 441, 435, 428]}
      roomsLeftAtPrice={3}
      onCompare={() => {}}
      onSelect={() => {}}
    />
  ),
};

export const SnapshotStayCard: Story = {
  ...TheEvidencePlate,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotScorecard: Story = {
  ...ReviewsAsScorecard,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotPrice: Story = {
  ...PriceShowsItsWork,
  parameters: { chromatic: { disableSnapshot: false } },
};
