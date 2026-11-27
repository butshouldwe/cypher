import { fireEvent, render, screen } from '@testing-library/react';
import { Profiler, useState, type ReactNode } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { PromptInput, StreamingText, ThinkingIndicator } from '../entries/ai';
import { ScrollProgress } from '../entries/reading';
import { TableOfContents } from '../entries/teaching';
import { Badge, Button, CommandPalette, ErrorState, Field, Skeleton } from '../entries/ui';
import { components } from '../../test/perf/manifest.json';

function profile(name: string, initial: ReactNode) {
  let commits = 0;
  const wrap = (child: ReactNode) => (
    <Profiler id={name} onRender={() => commits++}>
      {child}
    </Profiler>
  );
  const { rerender } = render(wrap(initial));
  return { update: (child: ReactNode) => rerender(wrap(child)), count: () => commits };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const scenarios = {
  Badge: () => {
    const sample = profile('Badge', <Badge tone="warning">Pending</Badge>);
    sample.update(<Badge tone="affirm">Verified</Badge>);
    expect(screen.getByText('Verified')).toBeTruthy();
    return sample.count();
  },
  Button: () => {
    const sample = profile('Button', <Button>Save</Button>);
    sample.update(<Button loading>Save</Button>);
    expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true');
    return sample.count();
  },
  CommandPalette: () => {
    function Palette() {
      const [open, setOpen] = useState(false);
      return <CommandPalette open={open} onOpenChange={setOpen} items={[]} />;
    }
    const sample = profile('CommandPalette', <Palette />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();
    return sample.count();
  },
  ErrorState: () => {
    const sample = profile('ErrorState', <ErrorState flag="Offline" title="Cannot connect" />);
    sample.update(
      <ErrorState flag="Offline" title="Still offline" actions={<button>Retry</button>} />,
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    return sample.count();
  },
  Field: () => {
    const input = ({ id }: { id: string }) => <input id={id} />;
    const sample = profile('Field', <Field label="Name">{input}</Field>);
    sample.update(
      <Field label="Name" error="Name is required">
        {input}
      </Field>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Name is required');
    return sample.count();
  },
  PromptInput: () => {
    const submit = vi.fn();
    function Composer() {
      const [value, setValue] = useState('');
      return <PromptInput value={value} onValueChange={setValue} onSubmit={submit} />;
    }
    const sample = profile('PromptInput', <Composer />);
    const textbox = screen.getByRole<HTMLTextAreaElement>('textbox');
    fireEvent.change(textbox, { target: { value: 'Find a stay' } });
    fireEvent.keyDown(textbox, { key: 'Enter' });
    expect(submit).toHaveBeenCalledWith('Find a stay');
    return sample.count();
  },
  ScrollProgress: () => {
    const sample = profile('ScrollProgress', <ScrollProgress data-testid="progress" />);
    expect(screen.getByTestId('progress')).toBeTruthy();
    // The scroll-driven CSS animation should not schedule a React commit.
    fireEvent.scroll(window);
    return sample.count();
  },
  Skeleton: () => {
    const sample = profile('Skeleton', <Skeleton data-testid="placeholder" shape="text" />);
    const before = screen.getByTestId('placeholder').className;
    sample.update(<Skeleton data-testid="placeholder" shape="circle" />);
    expect(screen.getByTestId('placeholder').className).not.toBe(before);
    return sample.count();
  },
  StreamingText: () => {
    const sample = profile('StreamingText', <StreamingText text="Found" streaming />);
    sample.update(<StreamingText text="Found a stay" streaming />);
    expect(screen.getByText('Found a stay')).toBeTruthy();
    return sample.count();
  },
  TableOfContents: () => {
    const items = [
      { id: 'intro', label: 'Intro' },
      { id: 'details', label: 'Details' },
    ];
    const sample = profile('TableOfContents', <TableOfContents items={items} />);
    // Model the bottom edge without relying on jsdom layout or observer delivery.
    const viewport = window.innerHeight;
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(viewport * 2);
    vi.stubGlobal('scrollY', viewport);
    fireEvent.scroll(window);
    expect(screen.getByRole('link', { name: 'Details' }).getAttribute('aria-current')).toBe(
      'location',
    );

    return sample.count();
  },
  ThinkingIndicator: () => {
    const sample = profile('ThinkingIndicator', <ThinkingIndicator label="Searching" />);
    sample.update(<ThinkingIndicator label="Comparing" />);
    expect(screen.getByRole('status').textContent).toBe('Comparing');
    return sample.count();
  },
};

for (const { component, renderCeiling } of components) {
  test(`R2 ${component} stays within its render-count ceiling`, () => {
    const scenario = scenarios[component as keyof typeof scenarios];
    if (!scenario) throw new Error(`Missing render scenario for ${component}`);
    const count = scenario();
    if (process.env['REPORT_RENDER_COUNTS'] === '1') console.info(`${component}: ${count}`);
    expect(count, `${component} recorded no React commits`).toBeGreaterThan(0);
    expect(
      count,
      `${component} committed ${count} times (ceiling: ${renderCeiling})`,
    ).toBeLessThanOrEqual(renderCeiling);
  });
}
