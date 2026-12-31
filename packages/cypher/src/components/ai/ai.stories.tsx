import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../ui/button';
import { ArtifactPreview } from './artifact-preview';
import { CitationCard } from './citation-card';
import { CodeDiff } from './code-diff';
import { Message, Thread } from './message';
import { StreamingText } from './streaming-text';
import { ThinkingIndicator } from './thinking-indicator';
import { TokenUsageBar } from './token-usage-bar';
import { ToolCallTimeline } from './tool-call-timeline';
import { TraceViewer } from './trace-viewer';

/** @summary Show streaming replies, citations, tool calls and token usage in an assistant thread. */
const meta = {
  title: 'AI/Surfaces',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Conversation: Story = {
  render: () => (
    <Thread className="w-[36rem]">
      <Message speaker="user" meta="reader · 09:15">
        Should we fine-tune, or is retrieval enough?
      </Message>
      <Message speaker="assistant" meta="assistant · 09:15">
        <StreamingText
          streaming
          text="Retrieval gets 90% of the quality with none of the retraining debt. The stronger question is what the remaining 10% is worth — and whose distribution"
        />
      </Message>
      <Message speaker="system">context compacted · 09:16</Message>
    </Thread>
  ),
};

export const Thinking: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      <ThinkingIndicator variant="dot" label="waiting for the bell…" />
      <ThinkingIndicator variant="line" />
      <ThinkingIndicator variant="shimmer" label="weighing the evidence…" />
    </div>
  ),
};

const calls = [
  {
    id: '1',
    name: 'read_file',
    status: 'success' as const,
    duration: '0.3s',
    detail: 'CYPHER-PRD.md',
  },
  {
    id: '2',
    name: 'grep',
    status: 'success' as const,
    duration: '0.1s',
    detail: 'pattern: "--cy-" · 214 hits',
  },
  { id: '3', name: 'run_tests', status: 'running' as const, detail: 'vitest · 68 files' },
  { id: '4', name: 'deploy_preview', status: 'pending' as const },
  {
    id: '5',
    name: 'fetch_bench',
    status: 'error' as const,
    duration: '4.0s',
    detail: 'ETIMEDOUT — series unreachable',
  },
];

export const Timeline: Story = {
  render: () => <ToolCallTimeline calls={calls} className="w-96" />,
};

export const Trace: Story = {
  render: () => (
    <TraceViewer className="w-[30rem]" calls={calls} summary="5 calls · 4.4s · 12.4k tok" />
  ),
};

export const Usage: Story = {
  render: () => (
    <TokenUsageBar
      className="w-96"
      budget={200000}
      softLimit={160000}
      segments={[
        { label: 'system', value: 24000 },
        { label: 'context', value: 88000 },
        { label: 'output', value: 31000 },
      ]}
    />
  ),
};

export const Citations: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <CitationCard
        href="#"
        index={1}
        source="note 042 · sample decision"
        title="Cache frequently requested catalog entries"
        excerpt="Keep product records in the database; cache entries expire after a short interval."
        relevance={0.92}
      />
      <CitationCard
        href="#"
        index={2}
        source="essay 002"
        title="A benchmark is someone else's distribution"
        relevance={0.71}
      />
    </div>
  ),
};

export const Artifact: Story = {
  render: () => (
    <div className="flex w-[30rem] flex-col gap-4">
      <ArtifactPreview
        name="decision-map.svg"
        kind="svg"
        actions={
          <Button intent="ghost" size="sm">
            open
          </Button>
        }
      >
        <div className="grid h-40 place-items-center font-mono text-[0.72rem] text-ink-muted uppercase">
          rendered artifact
        </div>
      </ArtifactPreview>
      <ArtifactPreview name="dashboard.html" kind="html" status="loading" />
      <ArtifactPreview name="broken.html" kind="html" status="error" />
    </div>
  ),
};

export const Diff: Story = {
  render: () => (
    <CodeDiff
      className="w-[34rem]"
      filename="packages/cypher/src/lib/cn.ts"
      diff={` import { tv } from 'tailwind-variants'
-import { clsx } from 'clsx'
-import { twMerge } from 'tailwind-merge'
+export { cn } from 'cnfast'
 
-export const cn = (...args) => twMerge(clsx(args))
 export const composed = tv({})`}
    />
  ),
};

// Static surfaces only; Conversation (streaming) and Thinking (pulses) stay off.
export const SnapshotUsage: Story = {
  ...Usage,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotCitations: Story = {
  ...Citations,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotDiff: Story = {
  ...Diff,
  parameters: { chromatic: { disableSnapshot: true } },
};

export const SnapshotTrace: Story = {
  ...Trace,
  parameters: { chromatic: { disableSnapshot: true } },
};
