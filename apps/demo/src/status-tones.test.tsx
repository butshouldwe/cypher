// This app typechecks against the built package, not the source aliases.
import {
  Alert,
  Badge,
  Text,
  type AlertProps,
  type BadgeProps,
  type BadgeSeriesProps,
  type StatusTone,
  type TextProps,
} from '@butshouldwe/cypher';

interface Notice extends AlertProps {
  id: string;
}
interface Label extends BadgeProps {
  id: string;
}
interface Copy extends TextProps {
  id: string;
}

const statuses: Record<string, StatusTone> = {
  idle: 'neutral',
  active: 'accent',
  complete: 'affirm',
  pending: 'warning',
  blocked: 'flag',
};
for (const [state, tone] of Object.entries(statuses)) {
  const notice: Notice = { id: `notice-${state}`, tone, title: state };
  const label: Label = { id: `label-${state}`, tone, children: state };
  const copy: Copy = { id: `copy-${state}`, tone, children: state };
  <Alert {...notice} />;
  <Badge {...label} />;
  <Text {...copy} />;
}

const category: BadgeSeriesProps = { series: 0, children: 'Team' };
<Badge {...category} />;
// @ts-expect-error A category cannot carry a status as well.
<Badge series={0} tone="affirm">
  Team
</Badge>;
