import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Profiler, useState, type ComponentProps, type ReactNode } from 'react';
import { afterAll, afterEach, expect, test, vi } from 'vitest';
import { components } from '../../test/perf/manifest.json';
import { installBrowserCallbacks } from '../../test/perf/browser-callbacks';

// Install before scenario imports so cached module references share one clock
// and the controllable observer/media implementations for the whole file.
vi.useFakeTimers({ loopLimit: 50 });
const callbacks = installBrowserCallbacks();
afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const [
  { PromptInput, StreamingText, ThinkingIndicator },
  { ScrollProgress },
  { TableOfContents },
  { Badge, Button, CommandPalette, ErrorState, Field, Skeleton },
] = await Promise.all([
  import('../entries/ai'),
  import('../entries/reading'),
  import('../entries/teaching'),
  import('../entries/ui'),
]);

let commits = 0;

async function settle(action: () => void) {
  await act(async () => action());
  await drainCallbacks(50);
}

// A commit can start new effects after act's callback returns. Require a
// quiet drain, including Vite's module queue, before counting commits.
async function drainCallbacks(remaining: number): Promise<void> {
  if (remaining === 0) throw new Error('Render scenario did not settle after 50 callback drains');
  const before = commits;
  await act(async () => {
    callbacks.flush();
    if (vi.getTimerCount() > 0) await vi.runAllTimersAsync();
    await vi.dynamicImportSettled();
  });
  callbacks.assertSupported();
  if (commits !== before || callbacks.pending || vi.getTimerCount() > 0) {
    await drainCallbacks(remaining - 1);
  }
}

async function profile(name: string, initial: ReactNode) {
  const wrap = (child: ReactNode) => (
    <Profiler id={name} onRender={() => commits++}>
      {child}
    </Profiler>
  );
  const view = render(wrap(initial));
  // Settle mount before the interaction so its update cannot hide a mount commit.
  await settle(() => {});
  return {
    update: (child: ReactNode) => settle(() => view.rerender(wrap(child))),
    count: () => commits,
  };
}

afterEach(() => {
  try {
    cleanup();
  } finally {
    callbacks.reset();
    vi.clearAllTimers();
    vi.restoreAllMocks();
  }
});

function Palette() {
  const [open, setOpen] = useState(false);
  return <CommandPalette open={open} onOpenChange={setOpen} items={[]} />;
}

const nameInput = ({ id }: { id: string }) => <input id={id} />;

const skeletonVariantProp = 'shape';
const skeletonPresentation = {
  text: { [skeletonVariantProp]: 'text' },
  circle: { [skeletonVariantProp]: 'circle' },
} satisfies Record<string, Pick<ComponentProps<typeof Skeleton>, typeof skeletonVariantProp>>;

const scenarios = {
  Badge: async () => {
    const sample = await profile('Badge', <Badge tone="warning">Pending</Badge>);
    await sample.update(<Badge tone="affirm">Verified</Badge>);
    expect(screen.getByText('Verified')).toBeTruthy();
    return sample.count();
  },
  Button: async () => {
    const sample = await profile('Button', <Button>Save</Button>);
    await sample.update(<Button loading>Save</Button>);
    expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true');
    return sample.count();
  },
  CommandPalette: async () => {
    const sample = await profile('CommandPalette', <Palette />);
    await settle(() => {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    });
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeTruthy();
    return sample.count();
  },
  ErrorState: async () => {
    const sample = await profile(
      'ErrorState',
      <ErrorState flag="Offline" title="Cannot connect" />,
    );
    await sample.update(
      <ErrorState flag="Offline" title="Still offline" actions={<button>Retry</button>} />,
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    return sample.count();
  },
  Field: async () => {
    const sample = await profile('Field', <Field label="Name">{nameInput}</Field>);
    await sample.update(
      <Field label="Name" error="Name is required">
        {nameInput}
      </Field>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Name is required');
    return sample.count();
  },
  PromptInput: async () => {
    const submit = vi.fn();
    function Composer() {
      const [value, setValue] = useState('');
      return <PromptInput value={value} onValueChange={setValue} onSubmit={submit} />;
    }
    const sample = await profile('PromptInput', <Composer />);
    const textbox = screen.getByRole<HTMLTextAreaElement>('textbox');
    await settle(() => {
      fireEvent.change(textbox, { target: { value: 'Find a stay' } });
    });
    await settle(() => {
      fireEvent.keyDown(textbox, { key: 'Enter' });
    });
    expect(submit).toHaveBeenCalledWith('Find a stay');
    return sample.count();
  },
  ScrollProgress: async () => {
    const sample = await profile('ScrollProgress', <ScrollProgress data-testid="progress" />);
    expect(screen.getByTestId('progress')).toBeTruthy();
    // The scroll-driven CSS animation should not schedule a React commit.
    await settle(() => {
      fireEvent.scroll(window);
    });
    return sample.count();
  },
  Skeleton: async () => {
    const sample = await profile(
      'Skeleton',
      <Skeleton data-testid="placeholder" {...skeletonPresentation.text} />,
    );
    const before = screen.getByTestId('placeholder').className;
    await sample.update(<Skeleton data-testid="placeholder" {...skeletonPresentation.circle} />);
    expect(screen.getByTestId('placeholder').className).not.toBe(before);
    return sample.count();
  },
  StreamingText: async () => {
    const sample = await profile('StreamingText', <StreamingText text="Found" streaming />);
    await sample.update(<StreamingText text="Found a stay" streaming />);
    expect(screen.getByText('Found a stay')).toBeTruthy();
    return sample.count();
  },
  TableOfContents: async () => {
    const items = [
      { id: 'intro', label: 'Intro' },
      { id: 'details', label: 'Details' },
    ];
    const sample = await profile(
      'TableOfContents',
      <>
        <TableOfContents items={items} />
        <h2 id="intro">Introduction</h2>
        <h2 id="details">Article details</h2>
      </>,
    );
    // Model the bottom edge without relying on jsdom layout.
    const viewport = window.innerHeight;
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(viewport * 2);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(viewport);
    await settle(() => {
      fireEvent.scroll(window);
    });
    expect(screen.getByRole('link', { name: 'Details' }).getAttribute('aria-current')).toBe(
      'location',
    );

    return sample.count();
  },
  ThinkingIndicator: async () => {
    const sample = await profile('ThinkingIndicator', <ThinkingIndicator label="Searching" />);
    await sample.update(<ThinkingIndicator label="Comparing" />);
    expect(screen.getByRole('status').textContent).toBe('Comparing');
    return sample.count();
  },
};

const scenarioByName = new Map(Object.entries(scenarios));

for (const { component, renderCeiling } of components) {
  test(`R2 ${component} stays within its render-count ceiling`, async () => {
    const scenario = scenarioByName.get(component);
    if (!scenario) throw new Error(`Missing render scenario for ${component}`);

    commits = 0;
    const count = await scenario();
    if (process.env['REPORT_RENDER_COUNTS'] === '1') console.info(`${component}: ${count}`);
    expect(count, `${component} recorded no React commits`).toBeGreaterThan(0);
    expect(
      count,
      `${component} committed ${count} times (ceiling: ${renderCeiling})`,
    ).toBeLessThanOrEqual(renderCeiling);
  });
}
