// TODO(token): allow #1c429f, #dce4fa, #a93529, 7px, 7px, #2352c8 — specimen and fixture values have no semantic token equivalent.
import { useEffect, useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { isRegistered, propsFor, register } from 'prop-for-that';
import {
  battery,
  clock,
  colorInput,
  cpuPressure,
  field,
  fieldState,
  formState,
  fps,
  imgColor,
  network,
  online,
  pageFocused,
  pointer,
  pointerLocal,
  scrollVelocity,
  select,
  truncated,
  visualViewport,
} from 'prop-for-that/plugins';
import { BatteryMeter } from './battery-meter';
import { CpuPressure } from './cpu-pressure';
import { NetworkBadge } from '../ui/network-badge';
import { TruncationTooltip } from '../ui/truncation-tooltip';
import { ScrollProgress } from '../ui/scroll-progress';
import { ClockFace } from './clock-face';
import { PagePresence } from './page-presence';
import { PaletteFromImage } from './palette-from-image';
import { TiltCard } from './tilt-card';
import { VelocityText } from './velocity-text';

const meta = {
  title: 'Expressive/Showcase/Prop-For-That Gallery',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs', '!manifest'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

const GLOBAL_PLUGINS = [
  pointer,
  scrollVelocity,
  online,
  pageFocused,
  network,
  battery,
  clock,
  fps,
  visualViewport,
  cpuPressure,
];
const GLOBAL_KEYS = [
  'viewport',
  'pointer',
  'scroll-velocity',
  'online',
  'page-focused',
  'network',
  'battery',
  'clock',
  'fps',
  'visual-viewport',
  'cpu-pressure',
];
const ELEMENT_PLUGINS = [
  pointerLocal,
  imgColor,
  truncated,
  field,
  fieldState,
  formState,
  select,
  colorInput,
];

function Tile({
  label,
  varNames,
  children,
}: {
  label: string;
  varNames: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-surface border border-line bg-paper p-4 shadow-rest">
      <span className="font-mono text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase">
        {label}
      </span>
      <div className="flex min-h-12 flex-1 items-center">{children}</div>
      <span className="font-mono text-[0.55rem] text-ink-faint">{varNames}</span>
    </div>
  );
}

/** A horizontal meter whose fill width is a CSS calc over live vars. */
function Meter({ width }: { width: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-pressed">
      <span className="block h-full rounded-full bg-accent" style={{ width }} />
    </span>
  );
}

const SUBJECT = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#1c429f"/><circle cx="90" cy="90" r="60" fill="#dce4fa"/><rect x="180" y="40" width="110" height="100" fill="#a93529"/></svg>',
)}`;

function GalleryDemo() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      for (const plugin of [...GLOBAL_PLUGINS, ...ELEMENT_PLUGINS]) {
        if (!isRegistered(plugin.key)) register(plugin);
      }
      const disposers = [propsFor(GLOBAL_KEYS)];
      const root = rootRef.current;
      if (root) {
        for (const [selector, keys] of [
          ['[data-bind=size-vis]', ['size', 'visibility']],
          ['[data-bind=range]', ['range']],
          ['[data-bind=field]', ['field', 'field-state']],
          ['[data-bind=form]', ['form-state']],
          ['[data-bind=select]', ['select']],
          ['[data-bind=color]', ['color-input']],
        ] as const) {
          const el = root.querySelector<HTMLElement>(selector);
          if (el) disposers.push(propsFor(el, [...keys]));
        }
      }
      return () => disposers.forEach((dispose) => dispose());
    } catch {
      return;
    }
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-canvas p-8">
      <ScrollProgress />
      <header className="mx-auto mb-8 max-w-5xl">
        <h1 className="font-display text-[length:var(--cy-type-headline-size)] text-ink">
          Runtime state, spoken in CSS
        </h1>
        <p className="mt-2 max-w-[var(--cy-measure)] text-[length:var(--cy-type-annotation-size)] text-ink-muted">
          Every tile reacts through prop-for-that's --live-* custom properties — bars, dots and
          transforms are CSS calcs over them. No tile re-renders; open devtools and watch the vars.
        </p>
      </header>

      <div className="mx-auto grid max-w-5xl grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
        <Tile label="pointer" varNames="--live-pointer-x-ratio / -y-ratio">
          <span className="relative block h-16 w-full rounded-plate border border-line bg-pressed">
            <span
              className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
              style={{
                left: 'calc(var(--live-pointer-x-ratio, 0.5) * 100%)',
                top: 'calc(var(--live-pointer-y-ratio, 0.5) * 100%)',
              }}
            />
          </span>
        </Tile>

        <Tile label="viewport" varNames="--live-vw / --live-vh">
          <Meter width="calc(clamp(0, var(--live-vw, 1280) / 2560, 1) * 100%)" />
        </Tile>

        <Tile label="scroll velocity" varNames="--live-scroll-velocity">
          <VelocityText text="leans with the scroll" className="font-display text-xl text-ink" />
        </Tile>

        <Tile label="fps" varNames="--live-fps">
          <Meter width="calc(clamp(0, var(--live-fps, 60) / 120, 1) * 100%)" />
        </Tile>

        <Tile label="battery → BatteryMeter" varNames="--live-battery-level / -charging">
          <BatteryMeter />
        </Tile>

        <Tile label="network" varNames="--live-net-type / -save-data / --live-online">
          <NetworkBadge />
        </Tile>

        <Tile label="clock → ClockFace" varNames="--live-hours / -minutes / -seconds">
          <ClockFace size={56} />
        </Tile>

        <Tile label="page focused → PagePresence" varNames="--live-page-focused">
          <PagePresence className="rounded-control bg-pressed px-2 py-1 font-mono text-[0.62rem] text-ink-soft">
            rests when you look away
          </PagePresence>
        </Tile>

        <Tile label="visual viewport" varNames="--live-vvp-scale">
          <Meter width="calc(clamp(0, var(--live-vvp-scale, 1) / 3, 1) * 100%)" />
        </Tile>

        <Tile label="cpu pressure → CpuPressure" varNames="--live-cpu-pressure">
          <CpuPressure />
        </Tile>

        <Tile label="size + visibility" varNames="--live-w / --live-aspect / --const-has-entered">
          <textarea
            data-bind="size-vis"
            aria-label="Resize me"
            defaultValue="resize me"
            className="h-14 w-full resize rounded-plate border border-line bg-paper-raised p-2 font-mono text-xs text-ink-soft"
          />
        </Tile>

        <Tile label="range" varNames="--live-value-pct">
          <span data-bind="range" className="flex w-full flex-col gap-2">
            <input
              type="range"
              aria-label="Live range"
              defaultValue={40}
              className="w-full accent-[var(--cy-accent)]"
            />
            <Meter width="calc(var(--live-value-pct, 0.4) * 100%)" />
          </span>
        </Tile>

        <Tile label="field + field-state" varNames="--live-length / -valid / -dirty / -touched">
          <span data-bind="field" className="flex w-full items-center gap-2">
            <input
              type="email"
              required
              placeholder="email"
              aria-label="Live field"
              className="w-full rounded-plate border border-line bg-paper-raised p-2 font-mono text-xs text-ink-soft"
            />
            <span
              className="size-[7px] shrink-0 rounded-full bg-affirm"
              style={{ opacity: 'var(--live-valid, 0)' }}
            />
            <span
              className="size-[7px] shrink-0 rounded-full bg-status-proposed"
              style={{ opacity: 'var(--live-dirty, 0)' }}
            />
          </span>
        </Tile>

        <Tile label="form-state" varNames="--live-completion / --live-all-valid">
          <form data-bind="form" className="flex w-full flex-col gap-2">
            <input
              required
              placeholder="claim"
              aria-label="Claim"
              className="rounded-plate border border-line bg-paper-raised p-1.5 font-mono text-xs"
            />
            <input
              required
              placeholder="evidence"
              aria-label="Evidence"
              className="rounded-plate border border-line bg-paper-raised p-1.5 font-mono text-xs"
            />
            <Meter width="calc(var(--live-completion, 0) * 100%)" />
          </form>
        </Tile>

        <Tile label="select" varNames="--live-index-pct / --live-option-count">
          <span data-bind="select" className="flex w-full flex-col gap-2">
            <select
              aria-label="Live select"
              className="rounded-plate border border-line bg-paper-raised p-1.5 font-mono text-xs text-ink-soft"
            >
              {['proposed', 'accepted', 'superseded', 'rejected'].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <Meter width="calc(var(--live-index-pct, 0) * 100%)" />
          </span>
        </Tile>

        <Tile label="color-input" varNames="--live-color">
          <span data-bind="color" className="flex w-full items-center gap-3">
            <input
              type="color"
              defaultValue="#2352c8"
              aria-label="Live color"
              className="size-9 cursor-pointer rounded-control border border-line bg-transparent"
            />
            <span
              className="h-8 flex-1 rounded-control border border-line"
              style={{ backgroundColor: 'var(--live-color, transparent)' }}
            />
          </span>
        </Tile>

        <Tile label="pointer-local → TiltCard" varNames="--live-local-pointer-x/y-ratio / -inside">
          <TiltCard glare className="w-full p-4">
            <span className="font-mono text-xs text-ink-muted">lean on me</span>
          </TiltCard>
        </Tile>

        <Tile label="truncated → TruncationTooltip" varNames="--live-truncated-x">
          <TruncationTooltip
            text="This sentence is deliberately longer than the tile so the ellipsis affordance has something honest to do."
            className="w-full"
          />
        </Tile>

        <Tile
          label="img-color → PaletteFromImage"
          varNames="--live-img / -accent / -dark / -light / -temp"
        >
          <PaletteFromImage src={SUBJECT} alt="Primary shapes test card" className="w-full" />
        </Tile>

        <Tile
          label="device sources"
          varNames="orientation / motion / keyboard / geo / media / video-color"
        >
          <p className="text-[0.62rem] leading-relaxed text-ink-faint">
            Bound the same way on real hardware: orientation and motion need a phone (motion powers
            useShake), keyboard needs a soft keyboard, geo prompts for permission, media/video-color
            want a playing element. Not faked here.
          </p>
        </Tile>
      </div>
      <div className="h-[40vh]" />
    </div>
  );
}

/** Every source, one wall: the runtime state layer wearing Cypher. */
export const Gallery: Story = {
  render: () => <GalleryDemo />,
};

// No Snapshot story: tiles bound to live runtime state (pointer, clock, fps, battery) — non-deterministic — a static frame would lie.
