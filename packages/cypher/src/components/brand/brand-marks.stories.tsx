import type { Meta, StoryObj } from '@storybook/react';
import { themeIds } from '../../tokens/tokens.gen';
import { BrandMark, brandMarks } from './brand-marks';

/*
 * The mark exploration: ten riffs on the cypher circle + microphone, all
 * token-dressed. Static SVG, so this file carries real snapshots per the
 * convention: one curated Snapshot grid + the Themes sweep.
 */
const meta = {
  title: 'Brand/Mark Exploration',
  component: BrandMark,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof BrandMark>;
export default meta;
type Story = StoryObj<typeof meta>;

function Plate({ id, name, thesis }: { id: string; name: string; thesis: string }) {
  return (
    <figure className="m-0 flex flex-col items-center gap-3 rounded-plate border border-line-strong bg-paper-raised p-6 text-center">
      <BrandMark variant={id} size={72} label={`${name} mark`} />
      <figcaption>
        <span className="block font-mono text-[0.62rem] tracking-[0.12em] text-ink uppercase">
          {name}
        </span>
        <span className="mt-1 block max-w-[16rem] text-[0.78rem] leading-snug text-ink-muted">
          {thesis}
        </span>
      </figcaption>
    </figure>
  );
}

/** All ten candidates with their theses — the review wall. */
export const TheTen: Story = {
  args: { variant: brandMarks[0]!.id },
  render: () => (
    <div className="bg-canvas min-h-screen p-8">
      <p className="mb-6 max-w-[38rem] font-mono text-[0.66rem] tracking-[0.1em] text-ink-faint uppercase">
        ten riffs on the cypher circle and the microphone · ink + accent tokens only · switch themes
        to re-dress
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
        {brandMarks.map((mark) => (
          <Plate key={mark.id} {...mark} />
        ))}
      </div>
    </div>
  ),
};

/** Curated snapshot: the ten marks, one row of identity. */
export const Snapshot: Story = {
  args: { variant: brandMarks[0]!.id },
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="bg-canvas flex flex-wrap items-center gap-8 p-10">
      {brandMarks.map((mark) => (
        <BrandMark key={mark.id} variant={mark.id} size={56} label={`${mark.name} mark`} />
      ))}
    </div>
  ),
};

/** Every world dresses the same silhouettes — the themeability proof. */
export const Themes: Story = {
  args: { variant: brandMarks[0]!.id },
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-2 p-4 md:grid-cols-2">
      {themeIds.map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          className="flex flex-wrap items-center gap-4 rounded-plate border border-line bg-canvas p-4"
        >
          <span className="w-36 font-mono text-[0.58rem] tracking-[0.1em] text-ink-faint uppercase">
            {theme}
          </span>
          {brandMarks.map((mark) => (
            <BrandMark
              key={mark.id}
              variant={mark.id}
              size={34}
              label={`${mark.name} in ${theme}`}
            />
          ))}
        </section>
      ))}
    </div>
  ),
};
