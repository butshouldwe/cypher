import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ArtifactPreview } from './artifact-preview';
import { CitationCard } from './citation-card';
import { CodeDiff } from './code-diff';
import { Message, Thread } from './message';
import { StreamingText } from './streaming-text';
import { ThinkingIndicator } from './thinking-indicator';
import { TokenUsageBar } from './token-usage-bar';
import { ToolCallTimeline } from './tool-call-timeline';
import { TraceViewer } from './trace-viewer';

describe('Thread/Message', () => {
  it('exposes a log with role-voiced turns', () => {
    render(
      <Thread>
        <Message speaker="user">q</Message>
        <Message speaker="assistant">a</Message>
      </Thread>,
    );
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeDefined();
  });
});

describe('StreamingText', () => {
  it('announces politely and marks busy while streaming', () => {
    const { container } = render(<StreamingText text="arriving" streaming />);
    const node = container.firstElementChild!;
    expect(node.getAttribute('aria-live')).toBe('polite');
    expect(node.getAttribute('aria-busy')).toBe('true');
  });
});

describe('ThinkingIndicator', () => {
  it('is a status with reduced-motion-safe animation', () => {
    const { container } = render(<ThinkingIndicator />);
    expect(screen.getByRole('status')).toBeDefined();
    expect(container.innerHTML).toContain('motion-reduce:animate-none');
  });
});

describe('ToolCallTimeline', () => {
  it('renders statuses accessibly', () => {
    render(
      <ToolCallTimeline
        calls={[
          { id: '1', name: 'grep', status: 'success' },
          { id: '2', name: 'deploy', status: 'error' },
        ]}
      />,
    );
    expect(screen.getByText(', success')).toBeDefined();
    expect(screen.getByText(', error')).toBeDefined();
  });
});

describe('TraceViewer', () => {
  it('shows the honest empty state', () => {
    render(<TraceViewer calls={[]} />);
    expect(screen.getByText('no calls recorded')).toBeDefined();
  });
});

describe('TokenUsageBar', () => {
  it('reports usage through the meter role', () => {
    render(
      <TokenUsageBar
        budget={1000}
        segments={[
          { label: 'ctx', value: 400 },
          { label: 'out', value: 100 },
        ]}
      />,
    );
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuenow')).toBe('500');
    expect(meter.getAttribute('aria-valuemax')).toBe('1000');
  });
});

describe('CitationCard', () => {
  it('renders source, title, and relevance', () => {
    render(
      <CitationCard href="#" index={1} source="adr-013" title="Memory layer" relevance={0.92} />,
    );
    expect(screen.getByRole('link')).toBeDefined();
    expect(screen.getByText('92% match')).toBeDefined();
  });
});

describe('CodeDiff', () => {
  it('classifies add/del lines and copies the post-image', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CodeDiff filename="cn.ts" diff={' keep\n-old line\n+new line'} />);
    expect(screen.getByText('new line')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'copy' }));
    expect(writeText).toHaveBeenCalledWith('keep\nnew line');
    expect(await screen.findByText('copied ✓')).toBeDefined();
  });
});

describe('ArtifactPreview', () => {
  it('renders each status honestly and the ready children', () => {
    const { rerender } = render(<ArtifactPreview name="chart.html" kind="html" status="loading" />);
    expect(screen.getByText('rendering…')).toBeDefined();
    rerender(<ArtifactPreview name="chart.html" status="error" errorMessage="sandbox died" />);
    expect(screen.getByText('sandbox died')).toBeDefined();
    rerender(<ArtifactPreview name="chart.html" status="empty" />);
    expect(screen.getByText('nothing produced yet')).toBeDefined();
    rerender(
      <ArtifactPreview name="chart.html" kind="html">
        <div>the artifact</div>
      </ArtifactPreview>,
    );
    expect(screen.getByText('the artifact')).toBeDefined();
    expect(screen.getByText('chart.html').closest('figcaption')).not.toBeNull();
  });
});

describe('reduced-motion guards on animated ai chrome', () => {
  it('StreamingText caret, TokenUsageBar fill, ToolCallTimeline pulse', () => {
    const { container: caret } = render(<StreamingText text="t" streaming />);
    expect(caret.innerHTML).toContain('motion-reduce:animate-none');
    const { container: bar } = render(
      <TokenUsageBar budget={10} segments={[{ label: 'a', value: 5 }]} />,
    );
    expect(bar.innerHTML).toContain('motion-reduce:transition-none');
    const { container: pulse } = render(
      <ToolCallTimeline calls={[{ id: '1', name: 'x', status: 'running' }]} />,
    );
    expect(pulse.innerHTML).toContain('animate-none');
  });
});
