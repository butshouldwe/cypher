// TODO(token): allow 10px, 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { useMemo, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { chartColor } from '../charts/chart-color-scale';

export interface GanttTask {
  id: string;
  label: string;
  start: Date;
  end: Date;
  series?: number;
  /** Ids of tasks this one depends on — drawn as elbow traces. */
  dependsOn?: string[];
  milestone?: boolean;
}

export interface GanttChartProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  tasks: GanttTask[];
}

const DAY_MS = 86400000;
const ROW_H = 34;
const LABEL_W = 148;

/** The plan against time: bars, dependency traces, milestone diamonds. */
export function GanttChart({ tasks, className, ...props }: GanttChartProps) {
  const { min, span } = useMemo(() => {
    const starts = tasks.map((task) => task.start.getTime());
    const ends = tasks.map((task) => task.end.getTime());
    const minimum = Math.min(...starts);
    return { min: minimum, span: Math.max(DAY_MS, Math.max(...ends) - minimum) };
  }, [tasks]);

  const x = (date: Date) => ((date.getTime() - min) / span) * 100;

  const rowIndex = new Map(tasks.map((task, index) => [task.id, index]));

  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-surface border border-line bg-paper-raised shadow-card',
        className,
      )}
      {...props}
    >
      <div className="relative" style={{ height: tasks.length * ROW_H + 16, minWidth: 560 }}>
        {tasks.map((task, index) => (
          <div
            key={task.id}
            className="absolute right-0 flex items-center border-b border-line/60"
            style={{ top: index * ROW_H + 8, height: ROW_H, left: 0 }}
          >
            <span
              className="shrink-0 truncate pr-3 pl-3 font-mono text-[0.68rem] text-ink-soft"
              style={{ width: LABEL_W }}
            >
              {task.milestone && (
                <span aria-hidden="true" className="mr-1 text-accent">
                  ◆
                </span>
              )}
              {task.label}
            </span>
            <div className="relative h-full flex-1">
              {task.milestone ? (
                <span
                  role="img"
                  aria-label={`${task.label}: milestone`}
                  className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45"
                  style={{ left: `${x(task.start)}%`, background: chartColor(task.series ?? 0) }}
                />
              ) : (
                <span
                  role="img"
                  aria-label={`${task.label}: ${task.start.toDateString()} to ${task.end.toDateString()}`}
                  className="absolute top-1/2 h-[10px] -translate-y-1/2 rounded-[1px]"
                  style={{
                    left: `${x(task.start)}%`,
                    width: `${Math.max(0.5, x(task.end) - x(task.start))}%`,
                    background: chartColor(task.series ?? 0),
                  }}
                />
              )}
              {task.dependsOn?.map((dep) => {
                const from = tasks[rowIndex.get(dep) ?? -1];
                if (!from) return null;
                return (
                  <span
                    key={dep}
                    aria-hidden="true"
                    className="absolute border-l border-dashed border-line-strong"
                    style={{
                      left: `${x(from.end)}%`,
                      top: `${((rowIndex.get(dep)! - rowIndex.get(task.id)!) * ROW_H) / 2}px`,
                      height: Math.abs((rowIndex.get(dep)! - rowIndex.get(task.id)!) * ROW_H) / 1,
                      transform: 'translateY(-50%)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

GanttChart.displayName = 'GanttChart';
