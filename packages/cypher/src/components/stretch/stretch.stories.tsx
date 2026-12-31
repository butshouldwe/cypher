// TODO(token): allow #2352c8, #2352c8, #2d6f52, #a93529, #8a6116, #1c1a15 — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { useRef, useState } from 'react';
import { Button } from '../ui/button';
import { Text } from '../ui/text';
import { Carousel } from './carousel';
import { ColorPicker } from './color-picker';
import { EventCalendar } from './event-calendar';
import { FileUpload } from './file-upload';
import { GanttChart } from './gantt';
import { InlineEdit } from './inline-edit';
import { KanbanBoard, type KanbanColumn } from './kanban';
import { Masonry } from './masonry';
import { QRCode } from './qr-code';
import { Rating } from './rating';
import { SignaturePad, type SignaturePadHandle } from './signature-pad';
import { TagInput } from './tag-input';
import { Timeline } from './timeline';

/** @summary Collect tags, files and signatures or organize work on calendars and boards. */
const meta = {
  title: 'Stretch/Data & Input',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const CarouselSlides: Story = {
  render: () => (
    <Carousel className="w-96" label="Claims">
      {['Evidence beats vibes', 'Clean reps win', 'Ask the question'].map((claim) => (
        <div
          key={claim}
          className="grid h-40 place-items-center rounded-surface border border-line bg-paper-raised px-8 text-center"
        >
          <Text variant="title">{claim}</Text>
        </div>
      ))}
    </Carousel>
  ),
};

export const Record: Story = {
  render: () => (
    <Timeline
      className="w-96"
      events={[
        {
          id: '1',
          when: 'Mar 22',
          title: 'Claim filed',
          body: 'LLM integration is a risk decision.',
        },
        { id: '2', when: 'Apr 03', title: 'Counterargument heard' },
        {
          id: '3',
          when: 'Apr 11',
          title: 'Benchmark mismatch',
          body: 'Someone else’s distribution.',
          flag: true,
        },
        { id: '4', when: 'May 02', title: 'Verdict: accepted' },
      ]}
    />
  ),
};

export const MasonryWall: Story = {
  render: () => (
    <Masonry className="w-[40rem]" columnWidth="12rem">
      {[90, 140, 70, 180, 110, 80, 150].map((h, i) => (
        <div
          key={i}
          style={{ height: h }}
          className="grid place-items-center rounded-plate border border-line bg-paper-raised font-mono text-[0.7rem] text-ink-muted"
        >
          plate {String(i + 1).padStart(2, '0')}
        </div>
      ))}
    </Masonry>
  ),
};

export const EditInPlace: Story = {
  render: function Render() {
    const [title, setTitle] = useState('LLM integration is a risk decision');
    return <InlineEdit label="Entry title" value={title} onChange={setTitle} className="w-96" />;
  },
};

export const Verdict: Story = {
  render: function Render() {
    const [score, setScore] = useState(3);
    return <Rating label="Evidence strength" value={score} onChange={setScore} />;
  },
};

export const ReadOnlyVerdict: Story = {
  render: () => (
    <div className="w-40">
      <Rating value={4} readOnly label="Score" />
    </div>
  ),
};

export const Tags: Story = {
  render: function Render() {
    const [tags, setTags] = useState(['llm', 'risk']);
    return (
      <TagInput
        className="w-96"
        label="Entry tags"
        value={tags}
        onChange={setTags}
        suggestions={['architecture', 'ai', 'evals', 'design-systems']}
      />
    );
  },
};

export const Intake: Story = {
  render: () => (
    <FileUpload
      className="w-96"
      accept=".md,.pdf"
      onFiles={() => {}}
      files={[
        { name: 'benchmark-notes.md', size: 14812 },
        { name: 'eval-run.pdf', size: 2100812, progress: 62 },
        { name: 'vibes.docx', size: 88123, error: 'not an accepted format' },
      ]}
      onRemove={() => {}}
    />
  ),
};

export const Signature: Story = {
  render: function Render() {
    const pad = useRef<SignaturePadHandle>(null);
    return (
      <div className="flex w-96 flex-col gap-3">
        <SignaturePad ref={pad} />
        <Button intent="ghost" size="sm" onClick={() => pad.current?.clear()}>
          clear
        </Button>
      </div>
    );
  },
};

export const Swatch: Story = {
  render: function Render() {
    const [hex, setHex] = useState('#2352c8');
    return (
      <ColorPicker
        value={hex}
        onChange={setHex}
        presets={['#2352c8', '#2d6f52', '#a93529', '#8a6116', '#1c1a15']}
      />
    );
  },
};

export const MachinePlate: Story = {
  render: () => <QRCode value="https://butshouldwe.com" caption="butshouldwe.com" logo="?" />,
};

export const Schedule: Story = {
  render: () => (
    <EventCalendar
      className="w-[44rem]"
      initialDate={new Date(2026, 6, 7)}
      events={[
        { id: '1', title: 'essay 003 draft', date: new Date(2026, 6, 7), series: 0 },
        { id: '2', title: 'eval run', date: new Date(2026, 6, 9), series: 1 },
        { id: '3', title: 'theme review', date: new Date(2026, 6, 9), series: 2 },
        { id: '4', title: 'ship batch', date: new Date(2026, 6, 14), series: 0 },
      ]}
    />
  ),
};

const lanes: KanbanColumn[] = [
  {
    id: 'ask',
    title: 'Asked',
    cards: [{ id: 'a', title: 'Should we fine-tune?', meta: 'entry 004' }],
  },
  {
    id: 'test',
    title: 'Under test',
    cards: [{ id: 'b', title: 'Benchmark the retrieval path', meta: '2 evals' }],
  },
  { id: 'answered', title: 'Answered', cards: [] },
];

export const Board: Story = {
  render: function Render() {
    const [columns, setColumns] = useState(lanes);
    return <KanbanBoard className="w-[52rem]" columns={columns} onChange={setColumns} />;
  },
};

export const Plan: Story = {
  render: () => (
    <GanttChart
      className="w-[44rem]"
      tasks={[
        {
          id: 'tokens',
          label: 'theme tokens',
          start: new Date(2026, 6, 1),
          end: new Date(2026, 6, 4),
          series: 0,
        },
        {
          id: 'primitives',
          label: 'primitives',
          start: new Date(2026, 6, 3),
          end: new Date(2026, 6, 9),
          series: 1,
          dependsOn: ['tokens'],
        },
        {
          id: 'charts',
          label: 'charts',
          start: new Date(2026, 6, 8),
          end: new Date(2026, 6, 12),
          series: 2,
          dependsOn: ['primitives'],
        },
        {
          id: 'ship',
          label: 'v1 ship',
          start: new Date(2026, 6, 14),
          end: new Date(2026, 6, 14),
          milestone: true,
          series: 0,
        },
      ]}
    />
  ),
};

// Static, date-free specimens; interactive/canvas/time-pinned stories stay off.
export const SnapshotTimeline: Story = {
  ...Record,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotMasonry: Story = {
  ...MasonryWall,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotUpload: Story = {
  ...Intake,
  parameters: { chromatic: { disableSnapshot: false } },
};

export const SnapshotQR: Story = {
  ...MachinePlate,
  parameters: { chromatic: { disableSnapshot: false } },
};
