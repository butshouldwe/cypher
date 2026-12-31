import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AgentTrace, type AgentTraceStep } from './agent-trace';

const lookup: AgentTraceStep = {
  id: 'lookup',
  kind: 'tool',
  name: 'Find sources',
  status: 'error',
  detail: 'Index unavailable',
};
const review: AgentTraceStep = {
  id: 'review',
  kind: 'sub-agent',
  name: 'Check claims',
  status: 'running',
  children: [lookup],
};
const plan: AgentTraceStep = {
  id: 'plan',
  kind: 'model',
  name: 'Make plan',
  status: 'success',
  duration: '1s',
  children: [review],
};

describe('AgentTrace', () => {
  it('R3: exposes a hidden failure at each closed level and remembers nested disclosures', () => {
    render(<AgentTrace steps={[plan]} />);
    const root = screen.getByRole('button', {
      name: /Make plan.*success.*failed inside/i,
      expanded: false,
    });
    expect(screen.queryByText('Check claims')).toBeNull();
    fireEvent.click(root);
    const nested = within(within(root.closest('li')!).getByRole('list'));
    fireEvent.click(nested.getByRole('button', { name: /Check claims.*failed inside/i }));
    fireEvent.click(screen.getByRole('button', { name: /Find sources.*error/i }));
    expect(screen.getByText('Index unavailable')).toBeDefined();
    fireEvent.click(root);
    expect(screen.queryByText('Index unavailable')).toBeNull();
    fireEvent.click(root);
    expect(screen.getByText('Index unavailable')).toBeDefined();
  });

  it('R2: requests a controlled change without overriding the caller', () => {
    const onOpenChange = vi.fn<(ids: string[]) => void>();
    const { rerender } = render(
      <AgentTrace steps={[review]} openIds={[]} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onOpenChange).toHaveBeenCalledWith(['review']);
    expect(screen.queryByText('Find sources')).toBeNull();
    rerender(<AgentTrace steps={[review]} openIds={['review']} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole('button', { name: /Check claims/ }));
    expect(onOpenChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByText('Find sources')).toBeDefined();
  });

  it('R3: keeps the focused disclosure and scroll offset as a run grows', () => {
    const { rerender } = render(<AgentTrace steps={[review]} defaultOpenIds={['review']} />);
    const button = screen.getByRole('button', { name: /Find sources/ });
    fireEvent.click(button);
    button.focus();
    const region = screen.getByRole('region');
    region.scrollTop = 80;
    rerender(
      <AgentTrace
        steps={[
          {
            ...review,
            status: 'success',
            children: [
              { ...lookup, status: 'success', detail: 'Two matches' },
              { id: 'end', kind: 'model', name: 'Summarize', status: 'pending' },
            ],
          },
        ]}
      />,
    );
    expect(document.activeElement).toBe(button);
    expect(region.scrollTop).toBe(80);
    expect(screen.getByText('Two matches')).toBeDefined();
    expect(screen.getByText('Summarize')).toBeDefined();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /Check claims/ }));
    expect(screen.queryByText('Failed inside')).toBeNull();
  });
});
