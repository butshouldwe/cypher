import type { Meta, StoryObj } from '@storybook/react';
import { TruncationTooltip } from './truncation-tooltip';
import { Gallery, Specimen } from '@/stories/snapshot';

const meta = {
  title: 'Content/Truncation Tooltip',
  component: TruncationTooltip,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { text: '' },
} satisfies Meta<typeof TruncationTooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

const LONG =
  'The claim survived four rounds of review before anyone thought to ask the only question this site is named after.';
const SHORT = 'Short enough to stand whole.';

/**
 * The …more chip exists only while the ellipsis is real: prop-for-that's
 * truncated source writes --live-truncated-x onto the clipped line, and the
 * chip's opacity and pointer-events ride it. Activate the chip to expand to
 * the full text in place. Engines without style queries degrade to the
 * native title tooltip.
 */
export const Clipped: Story = {
  render: () => <TruncationTooltip text={LONG} className="w-64" />,
};

/** When the text fits, the var is 0 and the chip simply is not there — no measurement code in the component. */
export const Fits: Story = {
  render: () => <TruncationTooltip text={SHORT} className="w-96" />,
};

/** Resize the panel to watch the affordance arrive exactly when the ellipsis does. */
export const ResizeMe: Story = {
  render: () => (
    <div className="w-72 resize-x overflow-hidden rounded-surface border border-line bg-paper p-4">
      <TruncationTooltip text={LONG} />
    </div>
  ),
};

// The resting line is static: widths pinned far from the truncation boundary.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1} caption="Clipped line with the armed chip; a fitting line stays chipless.">
      <Specimen label="clipped">
        <TruncationTooltip text={LONG} className="w-64" />
      </Specimen>
      <Specimen label="fits">
        <TruncationTooltip text={SHORT} className="w-96" />
      </Specimen>
    </Gallery>
  ),
};
