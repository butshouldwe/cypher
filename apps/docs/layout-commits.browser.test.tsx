// Install the DevTools hook before React DOM registers the renderer.
import { instrument } from 'bippy';
import { createRoot } from 'react-dom/client';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import '../../packages/cypher/src/styles.css';
import '../../packages/cypher/src/fonts.css';
import { Conversation } from '../../packages/cypher/src/components/ai/chat/conversation';
import { CypherBarChart } from '../../packages/cypher/src/components/charts/cypher-bar-chart';
import { CypherTimeSeriesChart } from '../../packages/cypher/src/components/charts/cypher-time-series-chart';
import { chromiumCeilings } from '../../packages/cypher/test/perf/manifest.json';

// The fractional-hours story exercises the feedback between tick spacing and margins.
const fixtures = {
  CypherTimeSeriesChart: (
    <CypherTimeSeriesChart
      from={0}
      to={10}
      formatTime={(value) => `${value}h`}
      chartTitle="Water flow"
      series={[
        {
          id: 'garden',
          label: 'Garden',
          color: 0,
          points: [
            { at: 1, value: 2 },
            { at: 2, value: 5 },
            { at: 4, value: null },
            { at: 7, value: 3 },
            { at: 9, value: 4 },
          ],
        },
      ]}
    />
  ),
  CypherBarChart: (
    <CypherBarChart
      data={Array.from({ length: 16 }, (_, i) => ({ label: `Bar ${i}`, values: [i + 1] }))}
    />
  ),
  Conversation: (
    <Conversation style={{ height: 180 }}>
      {Array.from({ length: 20 }, (_, i) => (
        <p key={i}>Message {i}</p>
      ))}
    </Conversation>
  ),
};

for (const name of Object.keys(chromiumCeilings) as (keyof typeof chromiumCeilings)[]) {
  for (const width of [375, 1280] as const) {
    test(`R2 ${name} at ${width}px stays within its layout commit ceiling`, async () => {
      await page.viewport(width, 800);
      expect(window.innerWidth).toBe(width);
      document.documentElement.dataset['theme'] = 'cypher';
      await document.fonts.load('12px "Red Hat Mono"');
      const host = document.createElement('div');
      document.body.append(host);
      let commits = 0;
      let error: unknown;
      const root = createRoot(host, {
        onUncaughtError: (cause) => {
          error = cause;
        },
      });
      const stop = instrument({
        onCommitFiberRoot(_, fiberRoot) {
          if ('containerInfo' in fiberRoot && fiberRoot.containerInfo === host) commits++;
        },
      });

      // Wait past ParentSize's trailing debounce as well as observer delivery.
      async function settle(initial: number, ready: () => boolean) {
        const start = performance.now();
        let quietSince = start;
        let frames = 0;
        while (performance.now() - start < 2000) {
          const before = commits;
          await new Promise<number>(requestAnimationFrame);
          if (error) throw error;
          if (before !== commits || !ready() || document.fonts.status !== 'loaded') {
            quietSince = performance.now();
            frames = 0;
          } else if (++frames >= 3 && performance.now() - quietSince >= 350) {
            expect(commits, 'No commit observed for this phase').toBeGreaterThan(initial);
            return;
          }
        }
        throw new Error(`${name} did not settle after ${commits} commits`);
      }

      try {
        root.render(fixtures[name]);
        if (name === 'Conversation') {
          const log = () => host.querySelector<HTMLElement>('[role="log"]');
          await settle(0, () => {
            const node = log();
            return (
              !!node &&
              node.scrollTop > 0 &&
              node.scrollTop === node.scrollHeight - node.clientHeight
            );
          });
          const mounted = commits;
          log()!.scrollTop = 0;
          await settle(mounted, () => !!host.querySelector('[aria-label="Jump to latest"]'));
        } else {
          const drawn = (size: number) =>
            host.querySelector('svg[role="img"]')?.getAttribute('width') === String(size);
          await settle(0, () => drawn(width));
          const mounted = commits;
          host.style.width = '335px';
          await settle(mounted, () => drawn(335));
        }
        console.log(`${name} ${width}: ${commits}`);
        expect(commits).toBeLessThanOrEqual(chromiumCeilings[name][width]);
      } finally {
        stop();
        root.unmount();
        host.remove();
      }
    });
  }
}
