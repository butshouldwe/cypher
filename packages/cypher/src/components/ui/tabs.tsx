import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { tabs } from './tabs.variants';

export interface TabsItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps extends ComponentPropsWithoutRef<typeof BaseTabs.Root> {
  tabs: TabsItem[];
  /** Accessible name for the tab list, not the outer container. */
  'aria-label'?: string | undefined;
  /** IDs of elements that label the tab list, such as a section heading. */
  'aria-labelledby'?: string | undefined;
}

/**
 * Data-driven tabs (flat API). The accent indicator glides between active
 * tabs on Base UI's --active-tab-* geometry, so the motion is pure CSS and
 * stills under reduced motion. The strip scrolls horizontally when it outgrows
 * its width, so it stays whole and touch-sized on a 375px screen. Works
 * uncontrolled (defaults to the first tab) or controlled via value /
 * onValueChange.
 * @summary Switches between panels using a row of labelled tabs.
 */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      tabs: items,
      className,
      value,
      defaultValue,
      'aria-label': label,
      'aria-labelledby': labelledBy,
      ...props
    },
    ref,
  ) => {
    const slots = tabs();
    return (
      <BaseTabs.Root
        ref={ref}
        value={value}
        // Seed defaultValue only when uncontrolled; passing both value and
        // defaultValue is contradictory. Falls back to the first tab.
        defaultValue={value === undefined ? (defaultValue ?? items[0]?.value) : undefined}
        className={cn(slots.root(), className)}
        {...props}
      >
        <div className={slots.scroll()}>
          <BaseTabs.List className={slots.list()} aria-label={label} aria-labelledby={labelledBy}>
            {items.map((item) => (
              <BaseTabs.Tab
                key={item.value}
                value={item.value}
                disabled={item.disabled}
                className={slots.tab()}
              >
                {item.label}
              </BaseTabs.Tab>
            ))}
            <BaseTabs.Indicator className={slots.indicator()} />
          </BaseTabs.List>
        </div>
        {items.map((item) => (
          <BaseTabs.Panel key={item.value} value={item.value} className={slots.panel()}>
            {item.content}
          </BaseTabs.Panel>
        ))}
      </BaseTabs.Root>
    );
  },
);

Tabs.displayName = 'Tabs';
