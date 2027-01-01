import { act, createEvent, render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Actions } from './chat/actions';
import { Conversation } from './chat/conversation';
import { PromptInput, usePromptSuggestion } from './chat/prompt-input';
import { Reasoning } from './chat/reasoning';
import { Tool } from './chat/tool';
import { Suggestions } from './chat/suggestions';

function setupSuggestion() {
  const accept = vi.fn<(value: string) => void>();
  const submit = vi.fn<(value: string) => void>();
  function Composer() {
    const [value, setValue] = useState('Sort');
    const suggestion = usePromptSuggestion('Sort the pears 🍐', accept);
    return (
      <PromptInput
        value={value}
        onValueChange={setValue}
        onSubmit={submit}
        suggestion={suggestion}
      />
    );
  }
  render(<Composer />);
  const field = screen.getByRole<HTMLTextAreaElement>('textbox');
  act(() => field.focus());
  fireEvent.select(field, { target: { selectionStart: 4, selectionEnd: 4 } });
  return { field, accept, submit };
}

describe('PromptInput', () => {
  it('R3: keeps a completion out of the message until plain Tab accepts it once', () => {
    const { field, accept, submit } = setupSuggestion();
    expect(screen.getByRole('status').textContent).toContain('Tab');
    expect(field.value).toBe('Sort');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(submit).toHaveBeenCalledExactlyOnceWith('Sort');
    expect(fireEvent.keyDown(field, { key: 'Tab', shiftKey: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: 'Tab' })).toBe(false);
    expect(field.value).toBe('Sort the pears 🍐');
    expect(fireEvent.keyDown(field, { key: 'Tab' })).toBe(true);
    expect(accept).toHaveBeenCalledExactlyOnceWith('Sort the pears 🍐');
  });
  it('R3: leaves Tab alone for selection, composition, dismissal and divergent input', () => {
    const { field, accept } = setupSuggestion();
    const select = (start: number, end = start) =>
      fireEvent.select(field, { target: { selectionStart: start, selectionEnd: end } });
    const skips = () => {
      expect(screen.queryByRole('button', { name: /Accept/ })).toBeNull();
      expect(fireEvent.keyDown(field, { key: 'Tab' })).toBe(true);
    };
    expect(screen.getByRole('button', { name: /Accept/ })).toBeTruthy();
    select(2, 4);
    skips();
    select(1);
    skips();
    select(4);
    fireEvent.compositionStart(field);
    skips();
    fireEvent.compositionEnd(field);
    expect(fireEvent.keyDown(field, { key: 'Tab', isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: 'Tab', keyCode: 229 })).toBe(true);
    fireEvent.change(field, { target: { value: 'Sort!' } });
    skips();
    fireEvent.change(field, { target: { value: 'Sort' } });
    expect(screen.getByRole('button', { name: /Accept/ })).toBeTruthy();
    fireEvent.keyDown(field, { key: 'Escape' });
    skips();
    expect(accept).not.toHaveBeenCalled();
  });

  it('R3: accepts by touch and restores the draft without a native edit command', () => {
    const { field } = setupSuggestion();
    const button = screen.getByRole('button', { name: /Accept/ });
    expect(fireEvent.pointerDown(button, { pointerType: 'touch' })).toBe(false);
    fireEvent.click(button);
    expect(field.value).toBe('Sort the pears 🍐');
    fireEvent.keyDown(field, { key: 'z', ctrlKey: true });
    expect(field.value).toBe('Sort');
  });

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
