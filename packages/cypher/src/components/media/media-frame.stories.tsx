// TODO(token): allow #31435a, #0e1621 — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { PLATES, plate } from '@/stories/plates';
import { MediaFrame } from './media-frame';

/*
 * §4 — the shared primitive of the media suite: aspect-locked (zero CLS),
 * media as evidence (FIG number · caption · credit), honest broken state.
 * Everything else in the suite composes this.
 */
const meta = {
  title: 'Media/Media Frame',
  component: MediaFrame,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof MediaFrame>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The full apparatus: plate number, caption, credit (colophon-grade). */
export const Plate: Story = {
  render: () => (
    <div className="w-full max-w-[30rem]">
      <MediaFrame
        src={PLATES[0].src}
        alt="Harbour at dusk, survey plate"
        fig={3}
        caption={PLATES[0].caption}
        credit={PLATES[0].credit}
      />
    </div>
  ),
};

/** Aspect is locked before a byte arrives: the layout never shifts. */
export const Aspects: Story = {
  render: () => (
    <div className="grid w-full max-w-[44rem] grid-cols-3 items-start gap-4">
      {(
        [
          [16 / 9, 'wide 16:9'],
          ['3 / 2', 'plate 3:2'],
          ['1 / 1', 'square'],
        ] as const
      ).map(([aspect, label]) => (
        <MediaFrame
          key={label}
          aspect={aspect}
          src={plate('#31435a', '#0e1621', label.toUpperCase())}
          alt=""
          caption={label}
        />
      ))}
    </div>
  ),
};

/** Media that never arrives is a designed absence, not a broken icon. */
export const BrokenMedia: Story = {
  render: () => (
    <div className="w-full max-w-[30rem]">
      <MediaFrame
        src="/this-plate-does-not-exist.jpg"
        alt="Missing survey plate"
        fig={7}
        caption="The plate that never arrived"
        credit="Archive gap"
      />
    </div>
  ),
};

/** Children mode: anything drawn, not fetched: diagrams, canvases, live SVG. */
export const DrawnNotFetched: Story = {
  render: () => (
    <div className="w-full max-w-[30rem]">
      <MediaFrame fig="DIAG. 1" caption="Code-drawn evidence" credit="Rendered in place">
        <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full bg-paper-raised">
          <circle cx="150" cy="90" r="52" fill="none" stroke="var(--cy-accent)" strokeWidth="2" />
          <line
            x1="30"
            y1="160"
            x2="270"
            y2="160"
            stroke="var(--cy-line-strong)"
            strokeDasharray="4 4"
          />
          <text
            x="150"
            y="96"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="14"
            fill="var(--cy-ink)"
          >
            ?
          </text>
        </svg>
      </MediaFrame>
    </div>
  ),
};

// The representative static arrangement (drawn children — nothing loads, nothing animates).
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={2} caption="MediaFrame: apparatus and aspects">
      <Specimen label="full apparatus">
        <div className="w-64">
          <MediaFrame fig={3} caption="Harbour at dusk" credit="Cypher survey">
            <div className="absolute inset-0 bg-pressed" />
          </MediaFrame>
        </div>
      </Specimen>
      <Specimen label="caption only, square">
        <div className="w-48">
          <MediaFrame aspect="1 / 1" caption="Unnumbered">
            <div className="absolute inset-0 bg-pressed" />
          </MediaFrame>
        </div>
      </Specimen>
    </Gallery>
  ),
};
