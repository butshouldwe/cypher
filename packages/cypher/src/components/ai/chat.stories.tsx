import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Message } from './message';
import { StreamingText } from './streaming-text';
import { Actions } from './chat/actions';
import { Conversation } from './chat/conversation';
import { PromptInput, type PromptAttachment } from './chat/prompt-input';
import { Reasoning } from './chat/reasoning';
import { Suggestions } from './chat/suggestions';
import { Tool } from './chat/tool';

const meta = {
  title: 'AI/Chat Kit',
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Composer: Story = {
  render: function Render() {
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);
    const [attachments, setAttachments] = useState<PromptAttachment[]>([
      { id: '1', name: 'benchmark.md' },
    ]);
    return (
      <div className="w-[34rem]">
        <PromptInput
          value={value}
          onValueChange={setValue}
          onSubmit={() => {
            setBusy(true);
            setTimeout(() => setBusy(false), 1500);
          }}
          busy={busy}
          onStop={() => setBusy(false)}
          attachments={attachments}
          onAttach={() =>
            setAttachments((a) => [...a, { id: String(a.length + 1), name: 'eval-run.json' }])
          }
          onRemoveAttachment={(id) => setAttachments((a) => a.filter((x) => x.id !== id))}
          toolbar={
            <span className="font-mono text-[0.6rem] tracking-[0.06em] text-ink-faint uppercase">
              assistant · model a
            </span>
          }
        />
      </div>
    );
  },
};

export const Reasoned: Story = {
  render: () => (
    <div className="flex w-[34rem] flex-col gap-3">
      <Reasoning duration={4} defaultOpen>
        <p>
          The question is retrieval vs fine-tuning. Retrieval avoids retraining debt; the residual
          10% is where fine-tuning earns its cost.
        </p>
        <p>
          Checking: does the corpus change faster than a fine-tune cycle? If yes, retrieval wins on
          freshness alone.
        </p>
      </Reasoning>
      <Tool
        name="search_corpus"
        status="success"
        duration="0.4s"
        defaultOpen
        input={'{ "query": "retrieval vs fine-tune tradeoffs", "k": 8 }'}
        output={'8 passages · top score 0.91 · "retrieval gets 90% at none of the retraining cost"'}
      />
      <Tool name="run_eval" status="running" input={'{ "suite": "routing", "n": 40 }'} />
    </div>
  ),
};

export const FullThread: Story = {
  render: function Render() {
    const [value, setValue] = useState('');
    const suggestions = [
      'Compare the two approaches',
      'What would change our mind?',
      'Show the eval numbers',
    ];
    return (
      <div className="flex h-[36rem] w-[38rem] flex-col rounded-surface border border-line bg-canvas">
        <Conversation className="px-4">
          <Message speaker="user" meta="reader · 09:15">
            Should we fine-tune, or is retrieval enough?
          </Message>
          <Message speaker="assistant" meta="assistant · 09:15">
            <Reasoning duration={4}>
              <p>Weighing retraining debt against the residual quality gap.</p>
            </Reasoning>
            <Tool name="search_corpus" status="success" duration="0.4s" className="my-2" />
            <StreamingText text="Retrieval gets you 90% of the quality with none of the retraining debt. The stronger question is what the remaining 10% is worth — and whose distribution it lives in." />
            <Actions
              className="mt-2"
              copyText="Retrieval gets you 90%…"
              actions={[
                { id: 'retry', label: 'Retry', icon: '↻', onClick: () => {} },
                { id: 'up', label: 'Good answer', icon: '↑', onClick: () => {} },
                { id: 'down', label: 'Bad answer', icon: '↓', onClick: () => {} },
              ]}
            />
          </Message>
        </Conversation>
        <div className="border-t border-line px-4 py-3">
          <Suggestions className="mb-2.5" items={suggestions} onSelect={setValue} />
          <PromptInput value={value} onValueChange={setValue} onSubmit={() => setValue('')} />
        </div>
      </div>
    );
  },
};

// Only the resting composer is static; Reasoned (running tool) and FullThread (streaming) stay off.
export const Snapshot: Story = {
  ...Composer,
  parameters: { chromatic: { disableSnapshot: false } },
};
