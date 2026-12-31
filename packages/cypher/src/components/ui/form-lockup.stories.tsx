import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useId, useRef, useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { Autocomplete } from './autocomplete';
import { Button } from './button';
import { Checkbox } from './checkbox';
import { Field, useField } from './field';
import { Input } from './input';
import { RadioGroup, RadioItem } from './radio-group';
import { Select } from './select';
import { Slider } from './slider';
import { Switch } from './switch';
import { Text } from './text';
import { Textarea } from './textarea';

/*
 * The full form lockup — every field type Cypher offers, wired to live
 * validation through Field + useField. This is the reference for building
 * any real form: labels, hints, announced errors, and a submit that only
 * proceeds when valid.
 */
const meta = {
  title: 'Complex/Form',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const CITIES = [
  'New York City',
  'Newark',
  'New Orleans',
  'Newport',
  'Newcastle',
  'Boston',
  'Chicago',
  'Los Angeles',
  'Lisbon',
  'London',
];

function BookingForm() {
  const name = useField({ required: true });
  const email = useField({
    required: true,
    validate: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? null : 'Enter a valid email.'),
  });
  const [destination, setDestination] = useState('');
  const [room, setRoom] = useState<string | null>(null);
  const [budget, setBudget] = useState(300);
  const [alerts, setAlerts] = useState(false);
  const [terms, setTerms] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const [succeeded, setSucceeded] = useState(false);
  const submitted = submitCount > 0;
  const formRef = useRef<HTMLFormElement>(null);
  const termsErrorId = useId();
  const notes = useField();

  const valid = Boolean(name.valid && email.valid && destination.trim() && room && terms);

  // On a failed submit, send focus (and the screen reader) to the first
  // invalid control. Inline role="alert" messages still announce; moving
  // focus guarantees the user lands on the problem, not a silent no-op.
  useEffect(() => {
    if (submitCount === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitCount]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    name.markTouched();
    email.markTouched();
    setSubmitCount((count) => count + 1);
    setSucceeded(valid);
  };

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={submit}
      className="flex w-full max-w-[30rem] flex-col gap-5 rounded-surface border border-line bg-paper-raised p-6 shadow-card"
    >
      <div>
        <Text variant="label" tone="accent" className="mb-1 block">
          Book a stay
        </Text>
        <Text as="h2" variant="title">
          Tell us the terms<span className="text-accent italic">.</span>
        </Text>
      </div>

      <Field label="Your name" required error={name.error}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            placeholder="Sample Reader"
            {...name.props}
          />
        )}
      </Field>

      <Field label="Email" required error={email.error} hint="For the confirmation only.">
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

      <Field
        label="Destination"
        required
        error={submitted && !destination.trim() ? 'Pick a destination.' : null}
      >
        {({ id }) => (
          <Autocomplete
            id={id}
            items={CITIES}
            value={destination}
            onValueChange={(v: string) => setDestination(v)}
            placeholder="Where to?"
            aria-invalid={submitted && !destination.trim()}
          />
        )}
      </Field>

      <Field label="Room type" required error={submitted && !room ? 'Choose a room.' : null}>
        {({ id }) => (
          <Select
            id={id}
            value={room ?? undefined}
            onValueChange={(v) => {
              if (typeof v === 'string') setRoom(v);
            }}
            placeholder="Select a room…"
            items={[
              { value: 'king', label: 'Deluxe King' },
              { value: 'suite', label: 'Premier Suite' },
              { value: 'twin', label: 'Twin' },
            ]}
          />
        )}
      </Field>

      <Field label={`Nightly budget · $${budget}`}>
        {() => (
          <Slider
            value={budget}
            onValueChange={(v) => setBudget(v as number)}
            min={100}
            max={700}
            step={10}
            aria-label="Nightly budget"
          />
        )}
      </Field>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <Text as="legend" variant="label" className="mb-1">
          Cancellation
        </Text>
        <RadioGroup defaultValue="free" aria-label="Cancellation">
          {[
            ['free', 'Free cancellation'],
            ['nonref', 'Non-refundable (−10%)'],
          ].map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2.5">
              <RadioItem value={v} />
              <Text as="span" variant="body" className="text-[0.9rem]">
                {l}
              </Text>
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3">
        <Switch
          checked={alerts}
          onCheckedChange={setAlerts}
          aria-label="Email me price-drop alerts for this stay"
        />
        <Text as="span" variant="body" className="text-[0.88rem]">
          Email me price-drop alerts for this stay
        </Text>
      </label>

      <Field label="Anything we should know?">
        {({ id }) => (
          <Textarea id={id} placeholder="Late arrival, accessibility needs…" {...notes.props} />
        )}
      </Field>

      <div className="flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-start gap-2.5">
          <Checkbox
            checked={terms}
            onCheckedChange={(c) => setTerms(c === true)}
            aria-label="I agree these are the terms"
            aria-invalid={submitted && !terms}
            aria-describedby={submitted && !terms ? termsErrorId : undefined}
            className="mt-0.5"
          />
          <Text as="span" variant="body" className="text-[0.82rem] text-ink-soft">
            I agree these are the terms. The price shown is the price paid.
          </Text>
        </label>
        {submitted && !terms && (
          <Text
            as="p"
            id={termsErrorId}
            role="alert"
            variant="annotation"
            className="m-0 flex items-center gap-1.5 text-flag"
          >
            <span aria-hidden="true">⚑</span>You must agree to the terms.
          </Text>
        )}
      </div>

      {succeeded && (
        <Text as="output" variant="body" className="m-0 flex items-center gap-1.5 text-accent-deep">
          <span aria-hidden="true">✓</span>Reserved. We sent the details to your email.
        </Text>
      )}

      <Button type="submit" intent="primary">
        Reserve →
      </Button>
    </form>
  );
}

export const FullBookingForm: Story = { render: () => <BookingForm /> };

// The whole form renders static on mount (fields closed, no errors yet).
export const Snapshot: Story = {
  ...FullBookingForm,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const ValidatesOnSubmit: Story = {
  render: () => <BookingForm />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('empty required fields error on blur', async () => {
      const name = canvas.getByLabelText(/your name/i);
      await userEvent.click(name);
      await userEvent.tab();
      await expect(await canvas.findByText('Required.')).toBeInTheDocument();
    });
    await step('bad email is caught', async () => {
      // /email/i also matches the "Email me price-drop alerts" switch label, so
      // target the email field by its unique placeholder.
      const email = canvas.getByPlaceholderText('you@example.com');
      await userEvent.type(email, 'not-an-email');
      await userEvent.tab();
      await expect(await canvas.findByText('Enter a valid email.')).toBeInTheDocument();
    });
    await step('submit moves focus to the first invalid field', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /reserve/i }));
      await expect(canvas.getByLabelText(/your name/i)).toHaveFocus();
    });
  },
};
