import { deepEqual } from 'node:assert/strict';
import { Fragment, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { bench, describe } from 'vitest';
import { PromptInput, StreamingText, ThinkingIndicator } from '../../src/entries/ai';
import { ScrollProgress } from '../../src/entries/reading';
import { TableOfContents } from '../../src/entries/teaching';
import { Badge, Button, CommandPalette, ErrorState, Field, Skeleton } from '../../src/entries/ui';
import { components } from './manifest.json';

const batchSize = 16;
const noop = () => undefined;

function repeat(count: number, node: ReactNode) {
  return Array.from({ length: count }, (_, i) => <Fragment key={i}>{node}</Fragment>);
}

interface Workload {
  fixture: (count: number) => ReactNode;
  output: string;
}

function instances(node: ReactNode, output: string): Workload {
  return { fixture: (count) => repeat(count, node), output };
}

const workloads = {
  Badge: instances(
    <Badge tone="warning" dot>
      Pending
    </Badge>,
    'span[aria-hidden="true"]',
  ),
  Button: instances(<Button loading>Save</Button>, 'button[aria-busy="true"]'),
  CommandPalette: {
    fixture: (count) => (
      <CommandPalette
        open
        hotkey={false}
        onOpenChange={noop}
        items={Array.from({ length: count }, (_, i) => ({ id: `cmd-${i}`, label: `Command ${i}` }))}
      />
    ),
    output: '[role="option"]',
  },
  ErrorState: instances(<ErrorState flag="Offline" title="Cannot connect" />, '[role="alert"]'),
  Field: instances(
    <Field label="Name" hint="Full name">
      {({ id }) => <input id={id} />}
    </Field>,
    'label',
  ),
  PromptInput: instances(
    <PromptInput value="Find a stay" onValueChange={noop} onSubmit={noop} />,
    'textarea',
  ),
  ScrollProgress: instances(<ScrollProgress />, '.cy-scroll-progress'),
  Skeleton: instances(<Skeleton />, '[aria-hidden="true"]'),
  StreamingText: instances(<StreamingText text="Found a stay" streaming />, '[aria-busy="true"]'),
  TableOfContents: {
    fixture: (count) => (
      <TableOfContents
        items={Array.from({ length: count }, (_, i) => ({
          id: `section-${i}`,
          label: `Section ${i}`,
        }))}
      />
    ),
    output: 'nav a',
  },
  ThinkingIndicator: instances(<ThinkingIndicator label="Searching" />, '[role="status"]'),
} satisfies Record<string, Workload>;

function mountCycle(tree: ReactNode, inspect?: () => void) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    flushSync(() => root.render(tree));
    inspect?.();
  } finally {
    root.unmount();
    container.remove();
  }
}

deepEqual(
  Object.keys(workloads).toSorted(),
  components.map(({ component }) => component).toSorted(),
  'bench names must match the hot-component manifest',
);

const failures: string[] = [];
for (const [component, { fixture, output }] of Object.entries(workloads)) {
  const large = fixture(batchSize);
  const runBatch = (inspect?: () => void) => {
    // Negative control: charge Badge for a second complete mount and teardown.
    if (component === 'Badge') mountCycle(large);
    mountCycle(large, inspect);
  };
  const checkOutput = (expected: number) => () => {
    const actual = document.body.querySelectorAll(output).length;
    if (actual !== expected)
      failures.push(`${component}: expected ${expected}, rendered ${actual}`);
  };

  // Vitest 4's plain bench runner does not execute suite hooks. Validate on
  // collection, off-clock, using the same callback registered for measurement.
  mountCycle(fixture(1), checkOutput(1));
  runBatch(checkOutput(batchSize));
  describe(component, () => {
    bench('mount and unmount (16 units)', runBatch);
  });
}

if (failures.length > 0) throw new Error(`Benchmark output did not scale:\n${failures.join('\n')}`);
