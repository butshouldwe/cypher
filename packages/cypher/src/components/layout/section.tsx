import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { section, type SectionVariants } from './section.variants';

export interface SectionProps extends ComponentPropsWithoutRef<'section'>, SectionVariants {}

/**
 * A page section: theme block-rhythm with an optional printed rule.
 * @summary Groups page content with vertical spacing and an optional divider.
 */
export const Section = forwardRef<HTMLElement, SectionProps>(
  ({ rule, rhythm, className, ...props }, ref) => (
    <section ref={ref} className={cn(section({ rule, rhythm }), className)} {...props} />
  ),
);

Section.displayName = 'Section';
