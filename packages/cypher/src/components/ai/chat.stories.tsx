import type { Meta, StoryObj } from '@storybook/react';
import { expect, spyOn, waitFor } from 'storybook/test';
import { Activity, Fragment, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '../ui/button';
import { Message, Thread } from './message';
import { ThinkingIndicator } from './thinking-indicator';
import { StreamingText } from './streaming-text';
import { Actions } from './chat/actions';
import { Conversation } from './chat/conversation';
import { PromptInput, usePromptSuggestion, type PromptAttachment } from './chat/prompt-input';
import { Reasoning } from './chat/reasoning';
import { Suggestions } from './chat/suggestions';
import { Tool } from './chat/tool';

/** @summary Compose prompts with attachments and let readers follow or act on replies. */
const meta = {
  title: 'AI/Chat Kit',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: {
      description: {
        component: `Use inline suggestions for one likely continuation of a draft. Use Suggestions chips for alternatives or starting points. Never suggest a commitment the writer has not made.

Pass the full proposed message to \`usePromptSuggestion(message, onAccept)\` and pass its result as \`suggestion\` to PromptInput. Keep the hook mounted and pass undefined while waiting. Only the remainder of a matching, nonempty draft appears. Tab or Accept inserts it through onValueChange; onAccept receives the complete message. Escape dismisses that proposal. Enter sends only what is in the field.

Keep the controlled value in sync without reformatting it. Native insertText keeps browser history where supported; otherwise Ctrl/Cmd+Z restores the last acceptance before the next edit. The fallback cannot populate platform undo menus.`,
      },
    },
    layout: 'centered',
  },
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

const initialMessage = 'Pack the';
const proposed = 'Pack the blue crate first.';

function CompletionExample({
  start = initialMessage,
  message = proposed,
  rtl = false,
}: {
  start?: string;
  message?: string;
  rtl?: boolean;
}) {
  const [value, setValue] = useState(start);
  const suggestion = usePromptSuggestion(message);
  return (
    <div className="w-[min(34rem,calc(100vw-2rem))]" dir={rtl ? 'rtl' : 'ltr'}>
      <PromptInput
        value={value}
        onValueChange={setValue}
        suggestion={suggestion}
        onSubmit={() => setValue('')}
      />
    </div>
  );
}

async function showCompletion({ canvas, userEvent }: Parameters<NonNullable<Story['play']>>[0]) {
  const field = canvas.getByRole('textbox');
  await userEvent.click(field);
  await userEvent.keyboard('{Control>}{End}{/Control}');
  field.scrollTop = field.scrollHeight;
  await expect(await canvas.findByRole('button', { name: /Accept/ })).toBeVisible();
}

/** Use for one predictable continuation, not a choice between prompts. */
export const InlineSuggestion: Story = {
  render: () => <CompletionExample />,
  play: showCompletion,
};

const notes = 'Back shelf: 2 pears 🍐, 1 bent tin…\nRecheck the label on';
export const WrappedSuggestion: Story = {
  render: () => (
    <CompletionExample
      start={notes}
      message={`${notes} crate-17b-theonewiththewobblyhandleandtheupsidedownstamp.\nLeave the lid loose, please!`}
    />
  ),
  play: showCompletion,
};

const inventory = Array.from({ length: 12 }, (_, i) => `Box ${i + 1}: check the seal.`).join('\n');

export const ScrolledSuggestion: Story = {
  render: () => (
    <CompletionExample start={inventory} message={`${inventory} Mark the last one in red.`} />
  ),
  play: async (context) => {
    await showCompletion(context);
    const field = context.canvas.getByRole('textbox');
    field.scrollTop = 0;
    await waitFor(() =>
      expect(context.canvas.queryByRole('button', { name: /Accept/ })).toBeNull(),
    );
    field.scrollTop = field.scrollHeight;
    await expect(await context.canvas.findByRole('button', { name: /Accept/ })).toBeVisible();
  },
};

export const RightToLeftSuggestion: Story = {
  render: () => (
    <CompletionExample
      rtl
      start="ضع الصندوق"
      message="ضع الصندوق الأزرق على الرف الثاني ثم أغلق الباب."
    />
  ),
  play: showCompletion,
};

export const AcceptedSuggestion: Story = {
  render: () => <CompletionExample />,
  play: async (context) => {
    await showCompletion(context);
    await context.userEvent.keyboard('{Tab}');
    await expect(context.canvas.getByRole('textbox')).toHaveValue(proposed);
  },
};

export const DismissedSuggestion: Story = {
  render: () => <CompletionExample />,
  play: async (context) => {
    await showCompletion(context);
    await context.userEvent.keyboard('{Escape}');
    await expect(context.canvas.queryByRole('button', { name: /Accept/ })).toBeNull();
    await expect(context.canvas.getByRole('textbox')).toHaveValue(initialMessage);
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

function replySteps(Chat: typeof Thread) {
  return function Render() {
    const [step, setStep] = useState(0);
    const actions = [
      'Start replies',
      'Add words',
      'Finish first',
      'Stop second',
      'Retry',
      'Simulate error',
      'Reset',
    ];
    return (
      <div className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-4">
        <Chat>
          <StreamingText text="Previous answer" />
          {step > 0 && (
            <>
              {step < 3 && <ThinkingIndicator />}
              <StreamingText streaming={step < 3} text={step === 1 ? 'First' : 'First answer'} />
              <StreamingText streaming={step < 4} text="Second" />
              {step === 4 && (
                <Actions
                  copyText="Second"
                  actions={[
                    { id: 'retry', label: 'Retry reply', icon: '↻', onClick: () => setStep(5) },
                  ]}
                />
              )}
              {step === 5 && <StreamingText streaming text="Retrying" />}
              {step === 6 && <Message speaker="system">Connection lost</Message>}
            </>
          )}
        </Chat>
        <Button onClick={() => setStep((step + 1) % actions.length)}>{actions[step]}</Button>
      </div>
    );
  };
}

export const ConversationReplies: Story = { render: replySteps(Conversation) };
export const ThreadReplies: Story = { render: replySteps(Thread) };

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
  parameters: { chromatic: { disableSnapshot: true } },
};

const exchanges = [
  [
    'Which trips are still missing receipts?',
    'Three train journeys in May, all on the coast route.',
  ],
  [
    'Did I forward the tickets?',
    'Yes. Two were in the same email, and the third was attached to your calendar invite.',
  ],
  [
    'Can I use the tickets instead?',
    'The tickets show the fare but not the payment method. The operator can issue receipts for all three.',
  ],
  [
    'Where do I find those?',
    'Open your booking history and choose Download receipt for each trip.',
  ],
  [
    'Which dates should I look for?',
    'Look for May 3, 11 and 22. The booking references are below.',
  ],
];

function ThreadExample({
  className,
  size = 'h-[36rem] w-[38rem]',
}: {
  className: string;
  size?: string;
}) {
  const [value, setValue] = useState('');
  const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);
  return (
    <div
      data-testid="chat"
      className={`flex ${size} max-w-[calc(100vw-2rem)] flex-col rounded-surface border border-line bg-canvas`}
    >
      <Conversation className={className}>
        {exchanges.map(([question, answer]) => (
          <Fragment key={question}>
            <Message speaker="user" meta="reader">
              {question}
            </Message>
            <Message meta="assistant">{answer}</Message>
          </Fragment>
        ))}
        <Tool
          name="find_bookings"
          status="success"
          output={'May 03: R36\nMay 11: J42\nMay 22: W18'}
        />
        {messages.map(({ id, text }) => (
          <Message key={id} speaker="user">
            {text}
          </Message>
        ))}
      </Conversation>
      <PromptInput
        className="m-4"
        value={value}
        onValueChange={setValue}
        onSubmit={(text) => {
          setMessages([...messages, { id: messages.length, text }]);
          setValue('');
        }}
      />
    </div>
  );
}

export const LongThread: Story = {
  render: () => <ThreadExample className="px-4" />,
};

// Existing consumers may already constrain the wrapper. Only the log should scroll.
const constrained = () => <ThreadExample className="min-h-0 flex-1 overflow-y-auto" />;

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const gap = (log: HTMLElement) => log.scrollHeight - log.clientHeight - log.scrollTop;

export const WheelAtEnd: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    const { userEvent } = await import('vitest/browser');
    const panel = canvas.getByTestId('chat');
    const log = canvas.getByRole('log');
    await document.fonts.ready;
    await frame();
    await frame();
    // A wheel tick past the end must not turn the next reflow into navigation.
    const tick = new Promise((resolve) => log.addEventListener('wheel', resolve, { once: true }));
    await userEvent.wheel(log, { delta: { y: 120 } });
    await tick;
    await frame();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    const height = log.clientHeight;
    // The taller panel clamps the offset before the narrower text rewraps.
    panel.style.height = `${panel.offsetHeight + 80}px`;
    const taller = log.clientHeight;
    panel.style.width = '18rem';
    await frame();
    await frame();
    await expect(taller).toBeGreaterThan(height);
    await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    await expect(canvas.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  },
};

export const ThreadLayout: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    const panel = canvas.getByTestId('chat');
    const log = canvas.getByRole('log');
    const composer = canvas.getByRole('textbox').closest('form')!;
    await document.fonts.ready;
    const checkWidth = async (width: number) => {
      panel.style.maxWidth = 'none';
      panel.style.width = `${width}px`;
      await frame();
      await frame();
      await expect(log.scrollHeight).toBeGreaterThan(log.clientHeight);
      await expect(composer.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        panel.getBoundingClientRect().bottom,
      );
      await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    };
    await checkWidth(390);
    await checkWidth(900);
    const fixed = panel.clientHeight;
    panel.style.height = 'auto';
    // Allow resize delivery to release the previous scroll range before paint.
    await frame();
    await frame();
    await expect(panel.clientHeight).toBeGreaterThan(fixed);
    await expect(log.scrollHeight).toBe(log.clientHeight);
  },
};

const checkMaxHeight: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  const panel = canvas.getByTestId('chat');
  const log = canvas.getByRole('log');
  const input = canvas.getByRole('textbox');
  await document.fonts.ready;
  const check = async () => {
    await frame();
    await frame();
    await expect(log.scrollHeight).toBeGreaterThan(log.clientHeight);
    await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    await expect(log.parentElement!.scrollHeight).toBe(log.parentElement!.clientHeight);
    const rect = input.getBoundingClientRect();
    await expect(log.getBoundingClientRect().bottom).toBeLessThanOrEqual(rect.top);
    await expect(input.closest('form')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      panel.getBoundingClientRect().bottom,
    );
    await expect(
      document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
    ).toBe(input);
  };
  const send = async (width: number) => {
    panel.style.maxWidth = `${width - 32}px`;
    await check();
    await userEvent.click(input);
    await expect(input).toHaveFocus();
    await userEvent.keyboard(`Trip ${width}{Enter}`);
    await canvas.findByText(`Trip ${width}`);
    await check();
  };
  await send(390);
  await send(900);
};

export const CappedThread: Story = {
  render: () => <ThreadExample size="max-h-[36rem] w-[26rem] gap-3" className="px-4" />,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: checkMaxHeight,
};

export const CappedWrapper: Story = {
  render: () => (
    <ThreadExample size="max-h-[70vh] w-[26rem] gap-3" className="min-h-0 flex-1 overflow-y-auto" />
  ),
  tags: ['!dev', '!autodocs', '!manifest'],
  play: checkMaxHeight,
};

async function stream(reply: HTMLElement, tick: () => Promise<void>) {
  const chunk = () => {
    reply.append(document.createElement('br'), 'Another stop confirmed.');
    return tick();
  };
  await chunk();
  await chunk();
  await chunk();
  await chunk();
}

export const ThreadUpdates: Story = {
  render: constrained,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByTestId('chat');
    const log = canvas.getByRole('log');
    const input = canvas.getByRole('textbox');
    const tool = canvas.getByRole('button', { name: /find_bookings/ });
    const jump = { name: 'Jump to latest' };
    await document.fonts.ready;
    await frame();
    await frame();
    const checkUpdates = async (reading: boolean) => {
      if (reading) {
        log.scrollTop = 80;
        await canvas.findByRole('button', jump);
      }
      const check = async () => {
        await frame();
        await frame();
        if (reading) {
          await expect(log.scrollTop).toBe(80);
          await expect(canvas.getByRole('button', jump)).toBeVisible();
        } else {
          await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
        }
      };
      const height = log.clientHeight;
      const month = reading ? 'June' : 'May';
      await userEvent.type(input, `${month}{Shift>}{Enter}{Enter}{/Shift}trips`);
      await expect(log.clientHeight).toBeLessThan(height);
      await check();
      await userEvent.keyboard('{Enter}');
      const message = await canvas.findByText(`${month} trips`);
      await check();
      const before = log.scrollHeight;
      tool.click();
      await check();
      await expect(log.scrollHeight).toBeGreaterThan(before);
      const image = new Image();
      image.alt = '';
      message.append(image);
      image.src =
        "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='120'/>";
      await image.decode();
      await check();
      await stream(message, check);
      panel.style.height = `${panel.offsetHeight - 80}px`;
      await check();
      tool.click();
      await check();
    };
    await checkUpdates(false);
    await checkUpdates(true);
  },
};

// Measure the sentence, not scrollTop: the browser must adjust it as history arrives.
export const ReadingHistory: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    const log = canvas.getByRole('log');
    const sentence = canvas.getByText(/Open your booking history/);
    const first = canvas.getByText(/Which trips/);
    await document.fonts.ready;
    await frame();
    await frame();
    log.scrollTop = (log.scrollHeight - log.clientHeight) * 0.6;
    await canvas.findByRole('button', { name: 'Jump to latest' });
    const position = () => sentence.getBoundingClientRect().top - log.getBoundingClientRect().top;
    const start = position();
    await expect(start).toBeGreaterThan(0);
    await expect(start).toBeLessThan(log.clientHeight);
    const image = new Image();
    image.alt = '';
    first.append(image);
    image.src =
      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='420'/>";
    await image.decode();
    await frame();
    await frame();
    const afterImage = position();
    const stack = log.firstElementChild!;
    stack.prepend(stack.firstElementChild!.cloneNode(true), stack.children[1]!.cloneNode(true));
    await frame();
    await frame();
    const afterHistory = position();
    await expect(Math.abs(afterImage - start)).toBeLessThanOrEqual(1);
    await expect(Math.abs(afterHistory - afterImage)).toBeLessThanOrEqual(1);
  },
};

// A send can clear the composer before the new message reaches the log.
export const DelayedMessage: Story = {
  tags: ['!dev', '!autodocs', '!manifest'],
  render: function Render() {
    const [value, setValue] = useState('One\nTwo\nThree\nFour\nFive');
    return (
      <div className="flex h-[24rem] w-[22rem] flex-col">
        <Conversation>
          {exchanges.map(([question, answer]) => (
            <Message key={question}>{answer}</Message>
          ))}
        </Conversation>
        <PromptInput value={value} onValueChange={setValue} onSubmit={() => setValue('')} />
      </div>
    );
  },
  play: async ({ canvas }) => {
    const log = canvas.getByRole('log');
    const input = canvas.getByRole<HTMLTextAreaElement>('textbox');
    await document.fonts.ready;
    await frame();
    await frame();
    const height = log.clientHeight;
    const message = document.createElement('p');
    message.style.whiteSpace = 'pre-line';
    message.style.lineHeight = '2';
    message.textContent = input.value;
    // Clear just before paint and deliver the reply in the next task. The
    // scroll event for the shorter composer can arrive with the new text.
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const expanded = log.clientHeight;
    log.firstElementChild!.append(message);
    await frame();
    await frame();
    await expect(expanded).toBeGreaterThan(height);
    await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    await expect(canvas.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  },
};

// Use separate React commits: measuring the composer between updates can
// briefly change the scroll range, even if its final height stays the same.
function IncomingReply({ draft = '' }: { draft?: string }) {
  const [value, setValue] = useState(draft);
  const [reply, setReply] = useState(draft ? 'Here are the stops:' : 'Thinking…');
  return (
    <>
      <div className={`flex w-[26rem] flex-col gap-3 ${draft ? 'max-h-[36rem]' : 'h-[36rem]'}`}>
        <Conversation className="px-4">
          {exchanges.map(([question, answer]) => (
            <Fragment key={question}>
              <Message speaker="user">{question}</Message>
              <Message>{answer}</Message>
            </Fragment>
          ))}
          <Message>
            <span className="whitespace-pre-line">{reply}</span>
          </Message>
        </Conversation>
        <PromptInput value={value} onValueChange={setValue} onSubmit={() => setValue('')} />
      </div>
      <button
        type="button"
        onClick={() => {
          if (!draft) flushSync(() => setReply(''));
          flushSync(() => setReply((text) => `${text}\nNext stop: the harbour.`));
        }}
      >
        Receive update
      </button>
    </>
  );
}

const checkReply: NonNullable<Story['play']> = async ({ canvas }) => {
  const log = canvas.getByRole('log');
  const update = canvas.getByRole('button', { name: 'Receive update' });
  const draft = canvas.getByRole<HTMLTextAreaElement>('textbox').value;
  await document.fonts.ready;
  await frame();
  await frame();
  const initial = log.scrollHeight;
  await expect(initial).toBeGreaterThan(log.clientHeight);
  async function deliver(remaining: number): Promise<void> {
    // Deliver after paint, before the next scroll event.
    await new Promise((resolve) => setTimeout(resolve, 0));
    update.click();
    await frame();
    await frame();
    if (remaining > 1) await deliver(remaining - 1);
  }
  await deliver(draft ? 20 : 1);
  await expect(log.scrollHeight).toBeGreaterThan(initial);
  await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
  await expect(canvas.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
};

export const ThinkingToReply: Story = {
  tags: ['!dev', '!autodocs', '!manifest'],
  render: () => <IncomingReply />,
  play: checkReply,
};

export const StreamingWithDraft: Story = {
  tags: ['!dev', '!autodocs', '!manifest'],
  render: () => <IncomingReply draft={'One\nTwo\nThree\nFour\nFive'} />,
  play: checkReply,
};

export const ReadingNearEnd: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    const log = canvas.getByRole('log');
    const sentence = canvas.getByText(/Look for May/);
    await document.fonts.ready;
    await frame();
    await frame();
    log.scrollTop -= 40;
    const jump = await canvas.findByRole('button', { name: 'Jump to latest' });
    const start = sentence.getBoundingClientRect().top;
    const image = new Image();
    image.alt = '';
    canvas.getByText(/Which trips/).append(image);
    image.src =
      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='420'/>";
    await image.decode();
    await frame();
    await frame();
    await frame();
    await expect(Math.abs(sentence.getBoundingClientRect().top - start)).toBeLessThanOrEqual(1);
    await expect(jump).toBeVisible();
  },
};

export const RestoredThread: Story = {
  tags: ['!dev', '!autodocs', '!manifest'],
  render: function Render() {
    const [hidden, setHidden] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setHidden(!hidden)}>
          Toggle chat
        </button>
        <Activity mode={hidden ? 'hidden' : 'visible'}>
          <ThreadExample className="px-4" size="h-[24rem] w-[22rem]" />
        </Activity>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const log = canvas.getByRole('log');
    const toggle = canvas.getByRole('button', { name: 'Toggle chat' });
    await document.fonts.ready;
    await frame();
    await frame();
    log.scrollTop = 700;
    await canvas.findByRole('button', { name: 'Jump to latest' });
    await expect(log.scrollTop).toBe(700);
    await userEvent.click(toggle);
    await expect(log).not.toBeVisible();
    await userEvent.click(toggle);
    await frame();
    await frame();
    await expect(log).toBeVisible();
    await expect(log.scrollTop).toBe(700);
    await expect(canvas.getByRole('button', { name: 'Jump to latest' })).toBeVisible();
  },
};

async function whileStreaming(reply: HTMLElement, move: () => Promise<void>) {
  let lines = 0;
  const timer = setInterval(() => {
    reply.append(document.createElement('br'), 'New line');
    lines++;
  }, 100);
  try {
    await move();
    const stopped = lines;
    await waitFor(() => expect(lines).toBeGreaterThanOrEqual(stopped + 3));
    await frame();
    await frame();
  } finally {
    clearInterval(timer);
  }
}

export const ArrowDuringReply: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    // A native key press scrolls the viewport; dispatching a key event alone does not.
    const { userEvent } = await import('vitest/browser');
    const log = canvas.getByRole('log');
    await document.fonts.ready;
    await frame();
    await frame();
    log.focus();
    // The driver can queue the key while lines arrive. Compare against the
    // position at keydown, before the browser performs its default scroll.
    let start = 0;
    log.addEventListener(
      'keydown',
      () => {
        start = log.scrollTop;
      },
      { once: true },
    );
    await whileStreaming(canvas.getByText(/Look for May/), () => userEvent.keyboard('{ArrowUp}'));
    await expect(log.scrollTop).toBeLessThan(start);
    await expect(canvas.getByRole('button', { name: 'Jump to latest' })).toBeVisible();
  },
};

export const TrackpadDuringReply: Story = {
  ...LongThread,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas }) => {
    const log = canvas.getByRole('log');
    await document.fonts.ready;
    await frame();
    await frame();
    const start = log.scrollTop;
    await whileStreaming(canvas.getByText(/Look for May/), async () => {
      // Model the scroll deltas of a slow trackpad gesture, not a single wheel notch.
      await new Promise<void>((resolve) => {
        let steps = 0;
        const timer = setInterval(() => {
          log.scrollBy(0, -6);
          steps++;
          if (steps === 30) {
            clearInterval(timer);
            resolve();
          }
        }, 30);
      });
    });
    await expect(log.scrollTop).toBe(start - 180);
    const jump = canvas.getByRole('button', { name: 'Jump to latest' });
    log.scrollTop += gap(log) - 60;
    await frame();
    await frame();
    await expect(jump).not.toBeInTheDocument();
    await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
    log.scrollBy(0, -1);
    await canvas.findByRole('button', { name: 'Jump to latest' });
  },
};

export const JumpToLatest: Story = {
  render: constrained,
  tags: ['!dev', '!autodocs', '!manifest'],
  play: async ({ canvas, userEvent }) => {
    const log = canvas.getByRole('log');
    const wrapper = log.parentElement!;
    const reply = canvas.getByText(/Look for May/);
    const media = window.matchMedia.bind(window);
    await document.fonts.ready;
    await frame();
    await frame();
    await expect(wrapper.scrollHeight).toBe(wrapper.clientHeight);
    const checkJump = async (reduce: boolean) => {
      log.scrollTop = 0;
      const button = await canvas.findByRole('button', { name: 'Jump to latest' });
      button.focus();
      const preference = spyOn(window, 'matchMedia').mockImplementation((query) =>
        media(query.includes('prefers-reduced-motion') ? (reduce ? 'all' : 'not all') : query),
      );
      try {
        await userEvent.keyboard('{Enter}');
        if (reduce) {
          await expect(Math.abs(gap(log))).toBeLessThanOrEqual(1);
        } else {
          await waitFor(() => expect(log.scrollTop).toBeGreaterThan(0));
          await expect(gap(log)).toBeGreaterThan(60);
          await stream(reply, frame);
          await waitFor(() => expect(Math.abs(gap(log))).toBeLessThanOrEqual(1), { timeout: 2500 });
        }
        await expect(log).toHaveFocus();
        await waitFor(() => expect(button).not.toBeInTheDocument());
      } finally {
        preference.mockRestore();
      }
    };
    await checkJump(true);
    await checkJump(false);
  },
};
