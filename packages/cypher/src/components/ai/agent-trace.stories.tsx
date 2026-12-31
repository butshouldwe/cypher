import { useState } from 'react';
import { expect } from 'storybook/test';
import preview from '../../../../../apps/docs/.storybook/preview';
import { Button } from '../ui/button';
import { AgentTrace, type AgentTraceStep } from './agent-trace';

const meta = preview.meta({
  component: AgentTrace,
  parameters: { chromatic: { disableSnapshot: true } },
  args: { className: 'mx-auto max-w-2xl' },
});
export default meta;

const brief: AgentTraceStep = {
  id: 'brief',
  name: 'Plan the field guide',
  kind: 'model',
  status: 'success',
  duration: '1.2 s',
  detail: 'Compare the nesting seasons of three shorebirds.',
};
const lookup: AgentTraceStep = {
  id: 'lookup',
  name: 'Search field notes',
  kind: 'tool',
  status: 'success',
  duration: '84 ms',
  detail: 'Found 18 observations from May to July.',
};
const check: AgentTraceStep = {
  id: 'check',
  name: 'Verify dates',
  kind: 'tool',
  status: 'error',
  duration: '3.0 s',
  detail: 'The archive did not respond. Two dates remain unverified.',
};
const research: AgentTraceStep = {
  id: 'research',
  name: 'Gather observations',
  kind: 'sub-agent',
  status: 'running',
  children: [lookup, check],
};
const draft: AgentTraceStep = {
  id: 'draft',
  name: 'Write species profiles',
  kind: 'model',
  status: 'pending',
};
const run = [brief, research, draft];

export const Handoff = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: { steps: run, defaultOpenIds: ['research', 'check'] },
  play: async ({ canvas, userEvent }) => {
    const parent = canvas.getByRole('button', { name: /Gather observations/ });
    await userEvent.click(parent);
    await expect(parent).toHaveAccessibleName(/Failed inside/);
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText(/Two dates remain/)).toBeVisible();
  },
});

export const Failed = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: { steps: [{ ...brief, children: [research] }] },
});
export const Empty = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: { steps: [] },
});
export const OneStep = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: { steps: [lookup] },
});
export const LongName = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: {
    steps: [
      {
        ...lookup,
        name: 'shorebird_observations_by_region_and_nesting_season_with_unverified_arrival_dates',
        detail: 'Records sorted by the date of the first sighting.',
      },
    ],
    defaultOpenIds: ['lookup'],
  },
});

const levels = Array.from({ length: 8 }, (_, index) => `group-${index}`);
const nested = levels.reduceRight<AgentTraceStep>(
  (child, id, index) => ({
    ...research,
    id,
    name: `Review group ${index + 1}`,
    children: [child],
  }),
  check,
);
export const DeeplyNested = meta.story({
  render: (args) => <AgentTrace {...args} />,
  args: { steps: [nested], defaultOpenIds: [...levels, 'check'] },
});

function LiveRun() {
  const [advanced, setAdvanced] = useState(false);
  const [openIds, setOpenIds] = useState(['research', 'lookup']);
  const retry: AgentTraceStep = {
    kind: 'tool',
    id: 'retry',
    name: 'Retry verification',
    status: 'running',
    detail: 'Checking the local copy.',
  };
  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <AgentTrace
        steps={
          advanced
            ? [brief, { ...research, children: [lookup, check, retry] }, draft]
            : [
                brief,
                {
                  ...research,
                  children: [{ ...lookup, status: 'running', detail: 'Reading the notes.' }],
                },
                draft,
              ]
        }
        openIds={openIds}
        onOpenChange={setOpenIds}
      />
      <Button intent="secondary" onClick={() => setAdvanced(!advanced)}>
        {advanced ? 'Reset run' : 'Advance run'}
      </Button>
    </div>
  );
}

export const ControlledRun = meta.story({ args: { steps: run }, render: () => <LiveRun /> });
