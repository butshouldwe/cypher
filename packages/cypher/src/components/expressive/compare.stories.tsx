import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { Gallery, Specimen } from '@/stories/snapshot';
import { cn } from '@/lib/cn';
import { Compare } from './compare';

const meta = {
  title: 'Expressive/Interaction/Compare',
  component: Compare,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Compare>;
export default meta;
type Story = StoryObj<typeof meta>;

const frame = 'grid place-items-center overflow-hidden';
const pane = 'h-64 w-[30rem] max-w-[86vw]';

/* A node pane carrying the butshouldwe motif: a phrase and its prominent `?`. */
function Ask({ q, tone, size = pane }: { q: string; tone: 'before' | 'after'; size?: string }) {
  return (
    <div className={cn(frame, size, tone === 'before' ? 'bg-pressed' : 'bg-accent-soft')}>
      <span
        className={cn(
          'font-display leading-none',
          tone === 'before' ? 'text-ink-muted' : 'text-ink',
        )}
        style={{ fontSize: 'clamp(1.6rem, 6vw, 2.9rem)' }}
      >
        {q}
        <span className="text-accent">?</span>
      </span>
    </div>
  );
}

/*
 * Two image panes: one frame, color-graded. Both draw the same accent gradient
 * from the theme; the raw side is the graded side desaturated, so the wipe
 * reads as one photo before and after a grade. Stand-in for real media on a
 * headless box, and it re-tints with every theme.
 */
const gradeBg =
  'radial-gradient(92% 130% at 28% 0%, var(--cy-accent-soft), transparent 58%), linear-gradient(158deg, var(--cy-accent-deep), var(--cy-accent) 58%, var(--cy-accent-soft))';
function Grade({ variant, size = pane }: { variant: 'raw' | 'graded'; size?: string }) {
  return (
    <div
      className={cn(frame, size)}
      style={{
        backgroundImage: gradeBg,
        filter: variant === 'raw' ? 'grayscale(1) brightness(0.96)' : undefined,
      }}
    />
  );
}

/**
 * The headline: two live nodes, the question that names the brand. Drag the
 * grip, or focus it and use the arrows (Shift steps by ten, Home / End jump).
 * Labels are off here so the panes speak for themselves.
 */
export const CanWeShouldWe: Story = {
  args: { before: <Ask q="Can we" tone="before" />, after: <Ask q="Should we" tone="after" /> },
  render: () => (
    <Compare
      defaultValue={52}
      labels={false}
      label="Can we versus should we"
      before={<Ask q="Can we" tone="before" />}
      after={<Ask q="Should we" tone="after" />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const slider = within(canvasElement).getByRole('slider');
    await step('the grip is a keyboard slider', async () => {
      slider.focus();
      await expect(slider).toHaveFocus();
      const start = Number(slider.getAttribute('aria-valuenow'));
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      await expect(Number(slider.getAttribute('aria-valuenow'))).toBeGreaterThan(start);
      await userEvent.keyboard('{Home}');
      await expect(slider).toHaveAttribute('aria-valuenow', '0');
      await userEvent.keyboard('{End}');
      await expect(slider).toHaveAttribute('aria-valuenow', '100');
    });
  },
};

/** Image against image, with the optional Before / After tags naming each side. */
export const ColorGrade: Story = {
  args: { before: <Grade variant="raw" />, after: <Grade variant="graded" /> },
  render: () => (
    <Compare
      defaultValue={48}
      beforeLabel="Raw"
      afterLabel="Graded"
      label="Raw versus graded"
      before={<Grade variant="raw" />}
      after={<Grade variant="graded" />}
    />
  ),
};

/** The frame scales freely; the 44px grip and the edge stay constant. */
export const Sizes: Story = {
  args: {
    before: <Grade variant="raw" size="h-36 w-72 max-w-[86vw]" />,
    after: <Grade variant="graded" size="h-36 w-72 max-w-[86vw]" />,
  },
  render: () => (
    <div className="flex flex-col items-center gap-8">
      <Compare
        defaultValue={50}
        beforeLabel="Raw"
        afterLabel="Graded"
        before={<Grade variant="raw" size="h-36 w-72 max-w-[86vw]" />}
        after={<Grade variant="graded" size="h-36 w-72 max-w-[86vw]" />}
      />
      <Compare
        defaultValue={50}
        labels={false}
        before={<Ask q="Can we" tone="before" size="h-72 w-[40rem] max-w-[86vw]" />}
        after={<Ask q="Should we" tone="after" size="h-72 w-[40rem] max-w-[86vw]" />}
      />
    </div>
  ),
};

/** Nothing animates on its own; the grip's grow is the only motion and it stills under reduced motion. */
export const ReducedMotion: Story = {
  args: { before: <Ask q="Can we" tone="before" />, after: <Ask q="Should we" tone="after" /> },
  render: () => (
    <Compare
      defaultValue={50}
      before={<Ask q="Can we" tone="before" />}
      after={<Ask q="Should we" tone="after" />}
    />
  ),
};

/*
 * First captured Chromatic snapshot: the resting edge, grip and tags at a few
 * positions. A fixed defaultValue is a truthful still of a live component, so
 * a diff reflects the real clip, divider, grip shape and label plate.
 */
export const Snapshot: Story = {
  args: { before: <Grade variant="raw" />, after: <Grade variant="graded" /> },
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={3} caption="The clip edge, grip and tags at three resting positions.">
      {[30, 50, 70].map((v) => (
        <Specimen key={v} label={`${v}%`}>
          <Compare
            defaultValue={v}
            beforeLabel="Raw"
            afterLabel="Graded"
            before={<Grade variant="raw" size="h-40 w-64" />}
            after={<Grade variant="graded" size="h-40 w-64" />}
          />
        </Specimen>
      ))}
    </Gallery>
  ),
};

const THEMES = [
  'core',
  'cypher',
  'architect',
  'hermes',
  'teaching',
  'creation-engine',
  'crt-rain',
  'marble-circuit',
  'bubblegum',
  'daydream',
] as const;

/*
 * Second captured Chromatic snapshot: all ten worlds. The surface, ink, radius,
 * accent divider, grip shape and type all resolve from each theme's --cy-*
 * contract, so one component proves the whole theme sweep.
 */
export const Themes: Story = {
  args: { before: <Ask q="Can we" tone="before" />, after: <Ask q="Should we" tone="after" /> },
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex flex-col items-start gap-4 bg-canvas p-8"
        >
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
            {theme}
          </p>
          <Compare
            defaultValue={50}
            beforeLabel="Can we"
            afterLabel="Should we"
            label="Can we versus should we"
            before={<Ask q="Can we" tone="before" size="h-36 w-[22rem] max-w-full" />}
            after={<Ask q="Should we" tone="after" size="h-36 w-[22rem] max-w-full" />}
          />
        </div>
      ))}
    </div>
  ),
};
