import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { timeline } from './timeline.variants';

export interface TimelineEvent {
  id: string;
  when: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  /** Red-flag this event. */
  flag?: boolean;
}

export interface TimelineProps extends ComponentPropsWithoutRef<'ol'> {
  events: TimelineEvent[];
}

/** The record of what happened, in order — dated, titled, flaggable. */
export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(
  ({ events, className, ...props }, ref) => {
    const base = timeline();
    return (
      <ol ref={ref} className={cn(base.root(), 'm-0 list-none p-0', className)} {...props}>
        {events.map((event, index) => {
          const slots = timeline({ flag: event.flag });
          return (
            <li key={event.id} className={slots.item()}>
              {index < events.length - 1 && <span aria-hidden="true" className={slots.rail()} />}
              <span aria-hidden="true" className={slots.dot()} />
              <div className={slots.content()}>
                <p className={cn(slots.when(), 'm-0')}>{event.when}</p>
                <p className={cn(slots.title(), 'm-0')}>
                  {event.flag && (
                    <span aria-hidden="true" className="mr-1.5 text-flag">
                      ⚑
                    </span>
                  )}
                  {event.title}
                </p>
                {event.body && <p className={cn(slots.body(), 'm-0')}>{event.body}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  },
);

Timeline.displayName = 'Timeline';
