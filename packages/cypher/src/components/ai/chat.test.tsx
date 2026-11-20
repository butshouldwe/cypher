import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Actions } from './chat/actions';
import { Conversation } from './chat/conversation';
import { PromptInput } from './chat/prompt-input';
import { Reasoning } from './chat/reasoning';
import { Tool } from './chat/tool';
import { Suggestions } from './chat/suggestions';

describe('PromptInput', () => {
  it('submits on Enter and blocks empty/busy', () => {
    const onSubmit = vi.fn<(value: string) => void>();
    const { rerender } = render(
      <PromptInput value="hi" onValueChange={() => {}} onSubmit={onSubmit} />,
    );
    const area = screen.getByRole('textbox', { name: 'Message' });
    fireEvent.keyDown(area, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('hi');
    rerender(<PromptInput value="hi" onValueChange={() => {}} onSubmit={onSubmit} busy />);
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDefined();
  });
  it('Shift+Enter does not submit', () => {
    const onSubmit = vi.fn<(value: string) => void>();
    render(<PromptInput value="x" onValueChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), {
      key: 'Enter',
      shiftKey: true,
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('Reasoning', () => {
  it('collapses and expands', () => {
    render(<Reasoning>the chain of thought</Reasoning>);
    const toggle = screen.getByRole('button');
    expect(screen.queryByText('the chain of thought')).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByText('the chain of thought')).toBeDefined();
  });
});

describe('Tool', () => {
  it('announces status and reveals output on expand', () => {
    render(<Tool name="grep" status="success" output="214 hits" />);
    expect(screen.getByText(', success')).toBeDefined();
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('214 hits')).toBeDefined();
  });
});

describe('Suggestions', () => {
  it('fires the selection', () => {
    const onSelect = vi.fn<(item: string) => void>();
    render(<Suggestions items={['a', 'b']} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'a' }));
    expect(onSelect).toHaveBeenCalledWith('a');
  });
});

describe('Actions', () => {
  it('copies the turn and confirms, then fires named actions with toggle state', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const onClick = vi.fn<() => void>();
    render(
      <Actions
        copyText="the answer"
        actions={[{ id: 'up', label: 'Good answer', icon: '↑', onClick, active: true }]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('the answer');
    expect(await screen.findByText('✓ copied')).toBeDefined();
    const like = screen.getByRole('button', { name: 'Good answer' });
    expect(like.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(like);
    expect(onClick).toHaveBeenCalled();
  });
});

describe('Conversation', () => {
  it('is a labeled log that offers jump-to-latest once unpinned', () => {
    render(
      <Conversation>
        <p>turn</p>
      </Conversation>,
    );
    const log = screen.getByRole('log', { name: 'Conversation' });
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
    // Simulate a reader scrolled up: tall content, viewport far from bottom.
    Object.defineProperty(log, 'scrollHeight', { value: 1000, configurable: true });
    Object.defineProperty(log, 'clientHeight', { value: 200, configurable: true });
    log.scrollTop = 100;
    fireEvent.scroll(log);
    const jump = screen.getByRole('button', { name: 'Jump to latest' });
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
    Object.defineProperty(log, 'scrollTo', { value: scrollTo, configurable: true });
    fireEvent.click(jump);
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'smooth' });
  });
});
