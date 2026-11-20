import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Label } from './label';
import { Textarea } from './textarea';

const meta = {
  title: 'Primitives/Textarea',
  component: Textarea,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    // w-full max-w-96: fills a 375px iPhone canvas without overflowing it.
    <div className="flex w-full max-w-96 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="claim">The claim</Label>
        <Textarea
          id="claim"
          required
          aria-describedby="claim-hint"
          placeholder="state it plainly, and we'll pressure-test it together"
        />
        <p id="claim-hint" className="text-[0.8rem] text-ink-muted">
          One sentence is plenty. We take it from there.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="rebuttal">Your rebuttal</Label>
        <Textarea
          id="rebuttal"
          aria-invalid
          aria-describedby="rebuttal-error"
          defaultValue="vibes"
        />
        <p id="rebuttal-error" className="text-[0.8rem] text-flag">
          Give us more than a feeling. What is the actual objection?
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="settled">Settled question</Label>
        <Textarea id="settled" disabled placeholder="locked once resolved" />
      </div>
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={1}>
      <Specimen label="default">
        <div className="w-96">
          <Textarea aria-label="default" placeholder="state it plainly…" />
        </div>
      </Specimen>
      <Specimen label="invalid">
        <div className="w-96">
          <Textarea aria-label="invalid" aria-invalid defaultValue="vibes" />
        </div>
      </Specimen>
      <Specimen label="disabled">
        <div className="w-96">
          <Textarea aria-label="disabled" disabled placeholder="disabled" />
        </div>
      </Specimen>
    </Gallery>
  ),
};
