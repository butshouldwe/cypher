import type { Meta, StoryObj } from '@storybook/react';
import { ContainerScroll } from './container-scroll';

const meta = {
  title: 'Expressive/Motion/Container Scroll',
  component: ContainerScroll,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof ContainerScroll>;
export default meta;
type Story = StoryObj<typeof meta>;

const LEDGER = [
  ['001', 'LLM integration is a risk decision', 'accepted'],
  ['002', 'A benchmark is someone else’s distribution', 'proposed'],
  ['003', 'Guardrails come before features', 'accepted'],
] as const;

function LedgerPlate() {
  return (
    <table className="w-full border-collapse font-mono text-xs text-ink-soft">
      <caption className="sr-only">Ledger entries standing up under scrutiny</caption>
      <thead>
        <tr className="text-left text-[0.6rem] tracking-[0.14em] text-ink-muted uppercase">
          <th scope="col" className="px-4 py-3 font-medium">
            No.
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Claim
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {LEDGER.map(([no, claim, status]) => (
          <tr key={no} className="border-t border-line">
            <td className="px-4 py-3 text-ink-faint">{no}</td>
            <td className="px-4 py-3">{claim}</td>
            <td className="px-4 py-3 text-accent">{status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The tilted plate lies on the desk and stands upright as you scroll into it —
 * pure CSS scroll-driven animation (animation-timeline: view()), no listeners.
 * Scroll down to watch it rise.
 */
export const StandsUpOnScroll: Story = {
  render: () => (
    <div className="py-[60vh]">
      <ContainerScroll
        header={
          <h2 className="m-0 font-display text-[length:var(--cy-type-headline-size)] text-ink">
            The record holds its posture
          </h2>
        }
      >
        <LedgerPlate />
      </ContainerScroll>
      <div className="h-[60vh]" />
    </div>
  ),
};

/** Without the header slot the plate carries the whole claim itself. */
export const PlateOnly: Story = {
  render: () => (
    <div className="py-[50vh]">
      <ContainerScroll>
        <LedgerPlate />
      </ContainerScroll>
      <div className="h-[50vh]" />
    </div>
  ),
};

/** Reduced motion (and engines without animation-timeline) get the upright plate from the start — the content never performs, it just is. */
export const ReducedMotion: Story = {
  render: () => (
    <ContainerScroll
      header={
        <h2 className="m-0 font-display text-[length:var(--cy-type-title-size)] text-ink">
          Already standing
        </h2>
      }
    >
      <LedgerPlate />
    </ContainerScroll>
  ),
};

// No Snapshot story: a scroll-driven stand-up (animation-timeline: view()) — a static frame would lie.
