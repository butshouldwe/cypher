import { render, screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Conversation } from './chat/conversation';
import { Message, Thread } from './message';
import { StreamingText } from './streaming-text';
import { ThinkingIndicator } from './thinking-indicator';

for (const Chat of [Conversation, Thread]) {
  it(`${Chat.displayName} mounts history quietly before enabling the log`, () => {
    render(
      <Chat>
        <StreamingText text="Previous answer" />
      </Chat>,
    );
    const log = screen.getByRole('log');
    const history = screen.getByText('Previous answer');
    expect(log.getAttribute('aria-live')).toBe('off');
    return waitFor(() => {
      expect(log.getAttribute('aria-live')).toBeNull();
      expect(screen.getByText('Previous answer')).toBe(history);
    });
  });
}

it('enables the log immediately when another message arrives during mount', () => {
  const history = <Message>Previous answer</Message>;
  const { rerender } = render(<Thread>{history}</Thread>);
  rerender(
    <Thread>
      {history}
      <Message>New answer</Message>
    </Thread>,
  );
  expect(screen.getByRole('log').getAttribute('aria-live')).toBeNull();
});

it('shares the outer log even when a thread groups the messages', () => {
  render(
    <Conversation>
      <Thread>
        <ThinkingIndicator />
        <StreamingText streaming text="Draft" />
      </Thread>
    </Conversation>,
  );
  const log = screen.getByRole('log');
  expect(log.querySelector('[role="status"], [aria-busy]')).toBeNull();
  expect(screen.getAllByRole('group')).toHaveLength(2);
  expect(screen.getByText('Draft').closest('[aria-live="polite"]')).not.toBeNull();
  expect(screen.getByText('Draft').closest('[aria-hidden="true"]')).not.toBeNull();
});

const lateStream = (streaming: boolean, text: string) => (
  <Thread>
    <StreamingText streaming={streaming} text={text} />
    {text && <StreamingText text="Other answer" />}
  </Thread>
);

it('keeps a live source for a stream started after mount, but not a finished sibling', () => {
  const { rerender } = render(lateStream(false, ''));
  const log = screen.getByRole('log');
  expect(log.querySelector('[aria-live]')).toBeNull();
  rerender(lateStream(true, 'Draft'));
  const source = screen.getByText('Draft').closest('[aria-live="polite"]');
  expect(source).not.toBeNull();
  rerender(lateStream(false, 'Answer'));
  expect(screen.getByText('Answer')).toBe(source);
  expect(source?.getAttribute('aria-live')).toBe('polite');
  expect(screen.getByText('Other answer').getAttribute('aria-live')).toBeNull();
});

it('keeps caller roles, live settings and busy states on their own elements', () => {
  render(
    <Conversation role="feed" aria-live="off" aria-busy>
      <Thread role="log" aria-live="assertive" aria-busy="false">
        <ThinkingIndicator role="alert" aria-live="off" aria-busy />
        <StreamingText role="note" aria-live="assertive" aria-busy={false} text="Answer" />
      </Thread>
    </Conversation>,
  );
  for (const [role, live, busy] of [
    ['feed', 'off', 'true'],
    ['log', 'assertive', 'false'],
    ['alert', 'off', 'true'],
    ['note', 'assertive', 'false'],
  ] as const) {
    const node = screen.getByRole(role);
    expect(node.getAttribute('aria-live')).toBe(live);
    expect(node.getAttribute('aria-busy')).toBe(busy);
  }
});
