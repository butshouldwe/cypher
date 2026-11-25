// TODO(token): allow 375px, 375px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { themeIds } from '@/tokens/tokens.gen';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Calendar, type DateRange } from './calendar';

const meta = {
  title: 'Complex/Calendar',
  component: Calendar,
  parameters: { layout: 'centered', chromatic: { disableSnapshot: true } },
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'inline-radio', options: ['single', 'range'] },
    locale: { control: 'text' },
  },
} satisfies Meta<typeof Calendar>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Single date. Arrow keys walk the grid; Enter or Space commits the day. */
export const Single: Story = {
  render: function Render() {
    const [date, setDate] = useState<Date | null>(new Date(2026, 6, 14));
    return (
      <Calendar
        value={date}
        initialMonth={new Date(2026, 6, 1)}
        onValueChange={(next) => setDate(next as Date)}
      />
    );
  },
};

/** A span reads as one continuous shape: a soft band with filled endpoints. */
export const Range: Story = {
  render: function Render() {
    const [range, setRange] = useState<DateRange>({
      from: new Date(2026, 6, 7),
      to: new Date(2026, 6, 18),
    });
    return (
      <Calendar
        mode="range"
        value={range}
        initialMonth={new Date(2026, 6, 1)}
        onValueChange={(next) => setRange(next as DateRange)}
      />
    );
  },
};

/**
 * Min/max window: only July 10 through 24 is selectable. Out-of-window days
 * stay in the grid (context) but strike through and refuse selection.
 */
export const MinMax: Story = {
  render: function Render() {
    const [date, setDate] = useState<Date | null>(new Date(2026, 6, 17));
    const min = new Date(2026, 6, 10);
    const max = new Date(2026, 6, 24);
    return (
      <Calendar
        value={date}
        initialMonth={new Date(2026, 6, 1)}
        isDateDisabled={(day) => day < min || day > max}
        onValueChange={(next) => setDate(next as Date)}
      />
    );
  },
};

/** A recurring rule (weekends off) rather than a fixed window. */
export const DisabledDates: Story = {
  render: () => (
    <Calendar
      initialMonth={new Date(2026, 6, 1)}
      isDateDisabled={(day) => day.getDay() === 0 || day.getDay() === 6}
    />
  ),
};

/**
 * Mobile-first proof at 375px: the card fits with room to spare and every day
 * cell clears the theme's touch floor (`--cy-target-min`). Nothing overflows.
 */
export const Narrow: Story = {
  parameters: { layout: 'padded' },
  render: function Render() {
    const [date, setDate] = useState<Date | null>(new Date(2026, 6, 14));
    return (
      <div className="w-[375px] max-w-full">
        <p className="mb-3 font-mono text-[0.65rem] tracking-[0.1em] text-ink-faint uppercase">
          375px · touch
        </p>
        <Calendar
          value={date}
          initialMonth={new Date(2026, 6, 1)}
          onValueChange={(next) => setDate(next as Date)}
        />
      </div>
    );
  },
};

/**
 * Keyboard model, exercised: focus a day, rove with the arrows, commit with
 * Enter. Roving tabindex carries real DOM focus with the active cell.
 */
export const Keyboard: Story = {
  render: function Render() {
    const [date, setDate] = useState<Date | null>(null);
    return (
      <Calendar
        value={date}
        initialMonth={new Date(2020, 0, 1)}
        onValueChange={(next) => setDate(next as Date)}
      />
    );
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const start = canvas.getByRole('button', { name: /January 15, 2020/ });
    await step('arrows carry focus across the grid', async () => {
      start.focus();
      await userEvent.keyboard('{ArrowRight}{ArrowDown}');
      await expect(document.activeElement?.getAttribute('aria-label')).toMatch(/January 23, 2020/);
    });
    await step('Enter commits the focused day', async () => {
      await userEvent.keyboard('{Enter}');
      const selected = canvas.getByRole('gridcell', { selected: true });
      await expect(within(selected).getByRole('button').getAttribute('aria-label')).toMatch(
        /January 23, 2020/,
      );
    });
  },
};

/**
 * The one static state ledger. Pinned to Jan 2020 so no live "today" marker
 * makes it time-dependent, and nothing here animates.
 */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: true } },
  render: () => {
    const initialMonth = new Date(2020, 0, 1);
    const min = new Date(2020, 0, 10);
    const max = new Date(2020, 0, 24);
    return (
      <Gallery cols={2} caption="Selected · range · disabled rule · bounded window.">
        <Specimen label="single selected">
          <Calendar
            value={new Date(2020, 0, 15)}
            initialMonth={initialMonth}
            onValueChange={() => {}}
          />
        </Specimen>
        <Specimen label="range (band + endpoints)">
          <Calendar
            mode="range"
            value={{ from: new Date(2020, 0, 7), to: new Date(2020, 0, 20) }}
            initialMonth={initialMonth}
            onValueChange={() => {}}
          />
        </Specimen>
        <Specimen label="weekends disabled">
          <Calendar
            initialMonth={initialMonth}
            isDateDisabled={(day) => day.getDay() === 0 || day.getDay() === 6}
          />
        </Specimen>
        <Specimen label="bounded window">
          <Calendar
            value={new Date(2020, 0, 17)}
            initialMonth={initialMonth}
            isDateDisabled={(day) => day < min || day > max}
            onValueChange={() => {}}
          />
        </Specimen>
      </Gallery>
    );
  },
};

/** Ten worlds, one month. The same grid re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true } },
  render: (_args, { parameters }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2">
      {themeIds.slice(parameters['themeStart'], parameters['themeEnd']).map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} theme`}
          className="flex flex-col items-start gap-4 bg-canvas p-6"
          style={{
            backgroundImage: 'var(--cy-texture-image)',
            backgroundSize: 'var(--cy-texture-size)',
          }}
        >
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            data-theme=&quot;{id}&quot;
          </p>
          <Calendar
            mode="range"
            value={{ from: new Date(2020, 0, 7), to: new Date(2020, 0, 20) }}
            initialMonth={new Date(2020, 0, 1)}
            onValueChange={() => {}}
          />
        </section>
      ))}
    </div>
  ),
};
