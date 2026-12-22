import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { accordion } from './accordion.variants';

export interface AccordionProps extends ComponentPropsWithoutRef<typeof BaseAccordion.Root> {}

/**
 * Ruled ledger of collapsible entries; compose with AccordionItem.
 * @summary Expands and collapses sections of related content.
 */
export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(
  ({ className, ...props }, ref) => {
    const slots = accordion();
    return <BaseAccordion.Root ref={ref} className={cn(slots.root(), className)} {...props} />;
  },
);

export interface AccordionItemProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseAccordion.Item>,
  'title'
> {
  title: ReactNode;
  /** Heading level for the trigger in the page outline. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/** One entry: printed title row with a rotating plus, height-animated panel. */
export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ title, headingLevel = 3, className, children, ...props }, ref) => {
    const slots = accordion();
    const Heading = `h${headingLevel}` as const;
    return (
      <BaseAccordion.Item ref={ref} className={cn(slots.item(), className)} {...props}>
        <BaseAccordion.Header render={<Heading />} className={slots.header()}>
          <BaseAccordion.Trigger className={slots.trigger()}>
            {title}
            <span aria-hidden="true" className={slots.marker()}>
              +
            </span>
          </BaseAccordion.Trigger>
        </BaseAccordion.Header>
        <BaseAccordion.Panel className={slots.panel()}>
          <div className={slots.content()}>{children}</div>
        </BaseAccordion.Panel>
      </BaseAccordion.Item>
    );
  },
);

Accordion.displayName = 'Accordion';
AccordionItem.displayName = 'AccordionItem';
