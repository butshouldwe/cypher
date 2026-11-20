import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Root } from './Root';
import { Trigger } from './Trigger';
import { Previous } from './Previous';
import { Next } from './Next';
import { Close } from './Close';
import { useArgusBaseContext } from '../internal/context';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B' },
  { id: 'c', kind: 'image', src: 'c.jpg', alt: 'C' },
];

function Probe() {
  const ctx = useArgusBaseContext('Probe');
  return (
    <div
      data-testid="probe"
      data-open={ctx.open}
      data-active-index={ctx.activeIndex}
      data-can-prev={ctx.canGoPrevious}
      data-can-next={ctx.canGoNext}
    />
  );
}

const probe = () => screen.getByTestId('probe');
const trigger = (container: HTMLElement) =>
  container.querySelector('[data-argus-base-trigger]') as HTMLButtonElement;

describe('Root', () => {
  it('uncontrolled: Trigger opens on its item; Close closes', () => {
    const { container } = render(
      <Root items={items}>
        <Trigger itemId="b" />
        <Probe />
        <Close />
      </Root>,
    );
    expect(probe().dataset['open']).toBe('false');
    fireEvent.click(trigger(container));
    expect(probe().dataset['open']).toBe('true');
    expect(probe().dataset['activeIndex']).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(probe().dataset['open']).toBe('false');
  });

  it('controlled: open prop drives state; the consumer owns transitions via onOpenChange', () => {
    const onOpenChange = vi.fn<(open: boolean) => void>();
    const { container, rerender } = render(
      <Root items={items} open={false} onOpenChange={onOpenChange}>
        <Trigger itemId="a" />
        <Probe />
      </Root>,
    );
    fireEvent.click(trigger(container));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // Still closed: controlled, and we haven't fed the new value back in yet.
    expect(probe().dataset['open']).toBe('false');
    rerender(
      <Root items={items} open={true} onOpenChange={onOpenChange}>
        <Trigger itemId="a" />
        <Probe />
      </Root>,
    );
    expect(probe().dataset['open']).toBe('true');
  });

  it('loop true (default): previous/next wrap at the boundaries', () => {
    const { container } = render(
      <Root items={items}>
        <Trigger itemId="a" />
        <Probe />
        <Previous />
        <Next />
      </Root>,
    );
    fireEvent.click(trigger(container));
    expect(probe().dataset['activeIndex']).toBe('0');
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(probe().dataset['activeIndex']).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(probe().dataset['activeIndex']).toBe('1');
  });

  it('loop false: previous/next clamp at the boundaries and the controls disable', () => {
    const { container } = render(
      <Root items={items} loop={false}>
        <Trigger itemId="a" />
        <Probe />
        <Previous />
        <Next />
      </Root>,
    );
    fireEvent.click(trigger(container));
    const previousButton = screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement;
    expect(previousButton.disabled).toBe(true);
    fireEvent.click(previousButton);
    expect(probe().dataset['activeIndex']).toBe('0');
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('empty items: stays closed, activeIndex is -1, does not error', () => {
    render(
      <Root items={[]} open={true}>
        <Probe />
      </Root>,
    );
    expect(probe().dataset['open']).toBe('false');
    expect(probe().dataset['activeIndex']).toBe('-1');
  });
});

describe('urlParam deep link', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('uncontrolled: a matching ?param=<id> seeds open + activeIndex at mount', () => {
    window.history.replaceState(null, '', '/?media=b');
    render(
      <Root items={items} urlParam="media">
        <Probe />
      </Root>,
    );
    expect(probe().dataset['open']).toBe('true');
    expect(probe().dataset['activeIndex']).toBe('1');
  });

  it('no match / no param: mounts closed as normal, no error', () => {
    window.history.replaceState(null, '', '/?media=nonexistent');
    render(
      <Root items={items} urlParam="media">
        <Probe />
      </Root>,
    );
    expect(probe().dataset['open']).toBe('false');
    expect(probe().dataset['activeIndex']).toBe('0');
  });

  it('while open, writes ?param=<active item id> via replaceState (no new history entry)', () => {
    window.history.replaceState(null, '', '/');
    const before = window.history.length;
    const { container } = render(
      <Root items={items} urlParam="media">
        <Trigger itemId="b" />
      </Root>,
    );
    fireEvent.click(trigger(container));
    expect(new URLSearchParams(window.location.search).get('media')).toBe('b');
    expect(window.history.length).toBe(before);
  });

  it('removes the param once closed', () => {
    window.history.replaceState(null, '', '/');
    const { container } = render(
      <Root items={items} urlParam="media">
        <Trigger itemId="a" />
        <Close />
      </Root>,
    );
    fireEvent.click(trigger(container));
    expect(new URLSearchParams(window.location.search).get('media')).toBe('a');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(new URLSearchParams(window.location.search).get('media')).toBeNull();
  });

  it('omitted urlParam: never touches the URL', () => {
    window.history.replaceState(null, '', '/');
    const { container } = render(
      <Root items={items}>
        <Trigger itemId="a" />
      </Root>,
    );
    fireEvent.click(trigger(container));
    expect(window.location.search).toBe('');
  });
});
