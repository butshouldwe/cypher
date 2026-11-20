import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Input } from './input';
import { Label } from './label';

const meta = {
  title: 'Primitives/Input',
  component: Input,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="q">Your question</Label>
        <Input id="q" placeholder="but should we…?" />
      </div>

      {/* Error wiring: aria-invalid + aria-describedby points at the message,
          and the mobile keyboard is typed for email entry. */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          aria-invalid
          aria-describedby="email-err"
          defaultValue="not-an-email"
        />
        <p id="email-err" className="font-body text-sm text-flag">
          Enter a valid email address.
        </p>
      </div>

      {/* Numeric intake surfaces the number pad on mobile. */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Amount</Label>
        <Input id="amount" inputMode="decimal" autoComplete="off" placeholder="0.00" />
      </div>

      <Input disabled aria-label="Disabled" placeholder="disabled" />

      <Input
        type="search"
        inputMode="search"
        enterKeyHint="search"
        aria-label="Search"
        placeholder="search the ledger…"
        icon={
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
            <path
              d="m10.5 10.5 3 3"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        }
      />
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={2}>
      <Specimen label="default">
        <div className="w-64">
          <Input aria-label="default" placeholder="but should we…?" />
        </div>
      </Specimen>
      <Specimen label="invalid">
        <div className="w-64">
          <Input aria-label="invalid" aria-invalid defaultValue="not-an-email" />
        </div>
      </Specimen>
      <Specimen label="disabled">
        <div className="w-64">
          <Input aria-label="disabled" disabled placeholder="disabled" />
        </div>
      </Specimen>
      <Specimen label="with icon">
        <div className="w-64">
          <Input
            aria-label="search"
            placeholder="search the ledger…"
            icon={
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="m10.5 10.5 3 3"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
        </div>
      </Specimen>
    </Gallery>
  ),
};
