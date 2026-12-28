import { deepEqual, equal, ok, throws } from 'node:assert/strict';
import { act, cleanup, fireEvent, render } from '@testing-library/react/pure';
import { afterEach, beforeEach, bench, describe, vi } from 'vitest';
import { StreamingText } from '../../src/entries/ai';
import { CypherBarChart } from '../../src/entries/charts';
import { Badge, CommandPalette, DataTable } from '../../src/entries/ui';
import { cn } from '../../src/lib/cn';
import { interactions } from './manifest.json';

interface Sample {
  run: () => void;
  changed: () => number;
  verify: (changes: number) => void;
  dispose?: () => void;
}

type Prepare = (count: number, inspecting: boolean) => Sample;
const noop = () => undefined;

const reply = (text: string) => <StreamingText text={text} streaming />;

const stream: Prepare = (count, inspecting) => {
  const { container, rerender } = render(reply('Reply:'));
  const chunks = Array.from({ length: count }, (_, i) => ` token${i}`);
  const observer = new MutationObserver(noop);
  if (inspecting) observer.observe(container, { characterData: true, subtree: true });
  return {
    run() {
      let text = 'Reply:';
      for (const chunk of chunks) {
        text += chunk;
        rerender(reply(text));
      }
    },
    changed: () => observer.takeRecords().length,
    verify(changes) {
      equal(changes, count);
      equal(container.textContent, `Reply:${chunks.join('')}`);
    },
    dispose: () => observer.disconnect(),
  };
};

const filter: Prepare = (count) => {
  const items = Array.from({ length: count }, (_, i) => ({
    id: String(i),
    label: i === 0 ? 'Save' : i % 2 ? `Send ${i}` : `Open ${i}`,
  }));
  const { getByRole, baseElement } = render(
    <CommandPalette open items={items} hotkey={false} onOpenChange={noop} />,
  );
  const input = getByRole('combobox');
  const options = () =>
    Array.from(baseElement.querySelectorAll('[role="option"]'), (row) => row.textContent);
  const initial = options();
  return {
    run() {
      fireEvent.input(input, { target: { value: 's' } });
      fireEvent.input(input, { target: { value: 'sa' } });
    },
    changed: () => initial.length - options().length,
    verify() {
      equal(initial.length, count);
      deepEqual(options(), ['Save']);
    },
  };
};

const sort: Prepare = (count) => {
  const data = Array.from({ length: count }, (_, i) => ({ rank: count - i }));
  const { container } = render(
    <DataTable
      data={data}
      pageSize={count}
      columns={[{ accessorKey: 'rank', header: 'Rank', sortDescFirst: false }]}
    />,
  );
  const header = container.querySelector('th button');
  ok(header);
  const ranks = () =>
    Array.from(container.querySelectorAll('tbody td'), (cell) => Number(cell.textContent));
  const initial = ranks();
  return {
    run() {
      fireEvent.click(header);
    },
    changed: () => ranks().filter((rank, i) => rank !== initial[i]).length,
    verify() {
      deepEqual(
        ranks(),
        Array.from({ length: count }, (_, i) => i + 1),
      );
    },
  };
};

const resize: Prepare = (count) => {
  // Drive the real ParentSize frame and debounce without timing a 300 ms wait.
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout'],
  });
  let deliver: (width: number) => void;
  class Observer extends ResizeObserver {
    constructor(private readonly notify: ResizeObserverCallback) {
      super(notify);
    }
    override observe(target: Element) {
      deliver = (width) => {
        const size = [{ inlineSize: width, blockSize: 280 }];
        this.notify(
          [
            {
              target,
              contentRect: new DOMRect(0, 0, width, 280),
              contentBoxSize: size,
              borderBoxSize: size,
              devicePixelContentBoxSize: size,
            },
          ],
          this,
        );
      };
    }
  }
  vi.stubGlobal('ResizeObserver', Observer);
  const data = Array.from({ length: count }, (_, i) => ({ label: `Bar ${i}`, values: [i + 1] }));
  const { container } = render(<CypherBarChart data={data} />);
  function resizeTo(width: number) {
    act(() => {
      deliver(width);
      vi.advanceTimersByTime(350);
    });
  }
  resizeTo(400);
  const widths = () =>
    Array.from(container.querySelectorAll('svg rect'), (bar) => Number(bar.getAttribute('width')));
  const initial = widths();
  return {
    run: () => resizeTo(800),
    changed: () => widths().filter((width, i) => width > (initial[i] ?? Infinity)).length,
    verify(changes) {
      equal(container.querySelector('svg[role="img"]')?.getAttribute('width'), '800');
      equal(initial.length, count);
      equal(changes, count);
    },
    dispose() {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    },
  };
};

const merge: Prepare = (count) => {
  const overrides = Array.from({ length: count }, (_, i) => `rounded-surface px-[${i}px]`);
  const result: string[] = [];
  return {
    run() {
      for (const override of overrides) result.push(cn('flex rounded-control px-2', override));
    },
    changed: () => result.filter((value, i) => value === `flex ${overrides[i]}`).length,
    verify(changes) {
      equal(changes, count);
    },
  };
};

const badges: Prepare = (count) => {
  const row = (className: string) =>
    Array.from({ length: count }, (_, i) => (
      <Badge key={i} tone="warning" className={className}>
        Pending
      </Badge>
    ));
  const { container, rerender } = render(row(''));
  const updated = row('px-6');
  return {
    run: () => rerender(updated),
    changed: () => container.querySelectorAll(':scope > .px-6').length,
    verify(changes) {
      equal(changes, count);
      for (const badge of container.children) ok(!badge.classList.contains('px-2.5'));
    },
  };
};

// R2: a no-op must never yield a credible timing. Count observable changes,
// not loop trips or elapsed time, on the same callback that goes on the clock.
function register(name: string, operation: string, prepare: Prepare, small: number, large: number) {
  let sample: Sample | undefined;
  function start() {
    sample = prepare(large, false);
  }
  function stop() {
    cleanup();
    sample?.dispose?.();
    sample = undefined;
  }
  function run() {
    if (!sample) throw new Error(`${name}: missing setup`);
    sample.run();
  }
  function inspect(count: number, action: () => void) {
    sample = prepare(count, true);
    try {
      action();
      const changes = sample.changed();
      ok(changes > 0, `${name}: no output changed`);
      sample.verify(changes);
      return changes;
    } finally {
      stop();
    }
  }
  throws(() => inspect(large, noop), { message: `${name}: no output changed` });
  const first = inspect(small, run);
  ok(inspect(large, run) > first, `${name}: output did not scale`);

  describe(`${name} update`, () => {
    // Simulation calls suite hooks around each invocation; plain Vitest 4
    // skips those and constructs a Tinybench task for each benchmark.
    beforeEach(start);
    afterEach(stop);
    bench(operation, run, {
      setup(task) {
        task.opts.beforeEach = start;
        task.opts.afterEach = stop;
      },
    });
  });
}

const cases = new Map<string, [Prepare, number, number]>([
  ['StreamingText', [stream, 1, 8]],
  ['CommandPalette', [filter, 4, 32]],
  ['DataTable', [sort, 4, 64]],
  ['CypherBarChart', [resize, 2, 16]],
  ['cn', [merge, 1, 1024]],
  ['Badge', [badges, 1, 16]],
]);

for (const { surface, operation } of interactions) {
  const scenario = cases.get(surface);
  ok(scenario, `Missing or duplicate interaction: ${surface}`);
  register(surface, operation, ...scenario);
  cases.delete(surface);
}
equal(cases.size, 0, 'Unlisted interaction');
