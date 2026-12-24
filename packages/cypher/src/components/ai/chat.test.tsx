import { createEvent, render, screen, fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Actions } from './chat/actions';
import { Conversation } from './chat/conversation';
import { PromptInput } from './chat/prompt-input';
import { Reasoning } from './chat/reasoning';
import { Tool } from './chat/tool';
import { Suggestions } from './chat/suggestions';

describe('PromptInput', () => {
  it.each([
    { isComposing: true, keyCode: 13 },
    { isComposing: false, keyCode: 229 },
  ])('leaves Enter to the IME (isComposing=$isComposing, keyCode=$keyCode)', (ime) => {
    const onSubmit = vi.fn<(value: string) => void>();
    render(<PromptInput value=" 日本 " onValueChange={() => {}} onSubmit={onSubmit} />);
    const area = screen.getByRole('textbox', { name: 'Message' });
    const confirm = createEvent.keyDown(area, { key: 'Enter', ...ime });
    fireEvent(area, confirm);
    expect.soft(onSubmit).not.toHaveBeenCalled();
    expect(confirm.defaultPrevented).toBe(false);

    const enter = createEvent.keyDown(area, { key: 'Enter', keyCode: 13 });
    fireEvent(area, enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith('日本');
  });
  it('submits on Enter and leaves IME confirmation alone while busy', () => {
    const onSubmit = vi.fn<(value: string) => void>();
    const { rerender } = render(
      <PromptInput value="hi" onValueChange={() => {}} onSubmit={onSubmit} />,
    );
    const area = screen.getByRole('textbox', { name: 'Message' });
    fireEvent.keyDown(area, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('hi');
    rerender(<PromptInput value="hi" onValueChange={() => {}} onSubmit={onSubmit} busy />);
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDefined();
    fireEvent.keyDown(area, { key: 'Enter' });
    const confirm = createEvent.keyDown(area, { key: 'Enter', isComposing: true });
    fireEvent(area, confirm);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(confirm.defaultPrevented).toBe(false);
  });
  it.each([{ value: 'hi', disabled: true }, { value: '' }, { value: '   ' }])(
    'blocks Enter for disabled or empty input %j',
    (props) => {
      const onSubmit = vi.fn<(value: string) => void>();
      render(<PromptInput {...props} onValueChange={() => {}} onSubmit={onSubmit} />);
      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), { key: 'Enter' });
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );
  it('Shift+Enter does not submit', () => {
    const onSubmit = vi.fn<(value: string) => void>();
    render(<PromptInput value="x" onValueChange={() => {}} onSubmit={onSubmit} />);
    const area = screen.getByRole('textbox', { name: 'Message' });
    const newline = createEvent.keyDown(area, { key: 'Enter', shiftKey: true });
    fireEvent(area, newline);
    expect(newline.defaultPrevented).toBe(false);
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

// Give the initial layout a scroll range. Adding it after mount would
// simulate a viewport resize, not a reader moving up from the end.
function sizeLog(log: HTMLDivElement | null) {
  if (!log) return;
  Object.defineProperties(log, {
    scrollHeight: { value: 1000, configurable: true },
    clientHeight: { value: 200, configurable: true },
  });
}

describe('Conversation', () => {
  it('is a labeled log that offers jump-to-latest once unpinned', () => {
    render(
      <Conversation ref={sizeLog}>
        <p>turn</p>
      </Conversation>,
    );
    const log = screen.getByRole('log', { name: 'Conversation' });
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
    expect(log.scrollTop).toBe(800);
    log.scrollTop = 100;
    fireEvent.scroll(log);
    const jump = screen.getByRole('button', { name: 'Jump to latest' });
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
    Object.defineProperty(log, 'scrollTo', { value: scrollTo, configurable: true });
    fireEvent.click(jump);
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'smooth' });
  });
  it('jumps instantly with reduced motion and gives the log focus', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    Object.defineProperty(reduced, 'matches', { value: true });
    const preference = vi.spyOn(window, 'matchMedia').mockReturnValue(reduced);
    try {
      render(<Conversation ref={sizeLog} />);
      const log = screen.getByRole('log');
      const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
      Object.defineProperty(log, 'scrollTo', { value: scrollTo });
      expect(log.scrollTop).toBe(800);
      fireEvent.scroll(log);
      expect(screen.queryByRole('button')).toBeNull();
      log.scrollTop = 799;
      fireEvent.scroll(log);
      fireEvent.click(screen.getByRole('button', { name: 'Jump to latest' }));
      expect(preference).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
      expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'instant' });
      expect(document.activeElement).toBe(log);
    } finally {
      preference.mockRestore();
    }
  });

  it('does not measure or scroll on a render and disconnects on unmount', () => {
    const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
    try {
      const { rerender, unmount } = render(<Conversation>Reply</Conversation>);
      const log = screen.getByRole('log');
      const read = vi.fn<() => number>(() => 400);
      const write = vi.fn<(value: number) => void>();
      Object.defineProperties(log, {
        scrollHeight: { get: read },
        scrollTop: { get: read, set: write },
        clientHeight: { get: read },
      });
      rerender(<Conversation>Reply</Conversation>);
      expect(read).not.toHaveBeenCalled();
      expect(write).not.toHaveBeenCalled();
      unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      disconnect.mockRestore();
    }
  });

  it('renders without ResizeObserver on the server and client', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    try {
      expect(renderToString(<Conversation>Message</Conversation>)).toContain('Message');
      render(<Conversation>Message</Conversation>);
      expect(screen.getByRole('log').textContent).toBe('Message');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
