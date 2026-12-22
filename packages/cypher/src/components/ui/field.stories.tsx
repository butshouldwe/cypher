import type { Meta, StoryObj } from '@storybook/react';
import { Field, useField } from './field';
import { Input } from './input';
import { Gallery, Specimen } from '@/stories/snapshot';

const meta = {
  title: 'Primitives/Field',
  component: Field,
  args: { label: '', children: () => null },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The labeled-control contract: Field mints the id, hands it to your control
 * through the children render prop, and wires aria-describedby to the hint and
 * the announced error. Any control that accepts an id can live inside.
 */
export const WithHint: Story = {
  render: () => (
    <Field
      label="Source URL"
      hint="Primary sources only — no summaries of summaries."
      className="w-80"
    >
      {({ id, describedBy }) => (
        <Input id={id} type="url" aria-describedby={describedBy} placeholder="https://" />
      )}
    </Field>
  ),
};

/** The error announces via role="alert"; the flag glyph is decorative. */
export const ErrorState: Story = {
  render: () => (
    <Field label="Claim" required error="A claim needs at least one source." className="w-80">
      {({ id, describedBy }) => (
        <Input
          id={id}
          aria-describedby={describedBy}
          aria-invalid
          defaultValue="LLMs never regress"
        />
      )}
    </Field>
  ),
};

/** The format stays in view while the error explains what to correct. */
export const HintAndError: Story = {
  render: () => (
    <Field label="Start date" hint="YYYY-MM-DD" error="Enter a date." className="w-72">
      {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} aria-invalid />}
    </Field>
  ),
};

function WiredEmail() {
  const email = useField({
    required: true,
    validate: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? null : 'Enter a valid email.'),
  });
  return (
    <Field label="Email" required error={email.error} hint="For the receipt only." className="w-80">
      {({ id, describedBy }) => (
        <Input
          id={id}
          type="email"
          aria-describedby={describedBy}
          placeholder="you@example.com"
          {...email.props}
        />
      )}
    </Field>
  );
}

/** useField supplies the live spine: touch it, leave it empty or malformed, and the error arrives on blur. */
export const LiveValidation: Story = { render: () => <WiredEmail /> };

// Field renders static on mount; the wired story's errors only exist after interaction.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <Gallery
      cols={1}
      caption="Label, hint and announced error — the three resting states of a field."
    >
      <Specimen label="hint">
        <Field label="Source URL" hint="Primary sources only." className="w-72">
          {({ id, describedBy }) => (
            <Input id={id} aria-describedby={describedBy} placeholder="https://" />
          )}
        </Field>
      </Specimen>
      <Specimen label="required + error">
        <Field label="Claim" required error="A claim needs at least one source." className="w-72">
          {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} aria-invalid />}
        </Field>
      </Specimen>
      <Specimen label="plain">
        <Field label="Working title" className="w-72">
          {({ id }) => <Input id={id} defaultValue="but should we?" />}
        </Field>
      </Specimen>
    </Gallery>
  ),
};
