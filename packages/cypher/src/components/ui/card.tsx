import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { card, type CardVariants } from './card.variants';

export interface CardProps extends ComponentPropsWithoutRef<'div'>, CardVariants {}

export interface CardHeaderProps extends ComponentPropsWithoutRef<'div'> {}
export interface CardContentProps extends ComponentPropsWithoutRef<'div'> {}
export interface CardFooterProps extends ComponentPropsWithoutRef<'div'> {}

/**
 * A sheet in the workshop stack: raised paper with a hairline border and the
 * theme's own elevation grammar (layered ink in Core, cast dark in Architect,
 * a stamped offset in Cypher). Set `interactive` for clickable cards that lift
 * on hover and keyboard focus, settle on press, and hold flat under reduced
 * motion. Set `accent` for the filed-sheet spine on the inline-start edge.
 * Padding follows the runtime `data-density` mode.
 * @summary Groups related content on a surface with optional interaction and accent styles.
 */
const CardRoot = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, interactive, accent, ...props }, ref) => {
    const { root } = card({ variant, interactive, accent });
    return <div ref={ref} className={cn(root(), className)} {...props} />;
  },
);

const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(({ className, ...props }, ref) => {
  const { header } = card();
  return <div ref={ref} className={cn(header(), className)} {...props} />;
});

const CardContent = forwardRef<HTMLDivElement, CardContentProps>(({ className, ...props }, ref) => {
  const { content } = card();
  return <div ref={ref} className={cn(content(), className)} {...props} />;
});

const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(({ className, ...props }, ref) => {
  const { footer } = card();
  return <div ref={ref} className={cn(footer(), className)} {...props} />;
});

CardRoot.displayName = 'Card';
CardHeader.displayName = 'CardHeader';
CardContent.displayName = 'CardContent';
CardFooter.displayName = 'CardFooter';

/* Flat API per the component canon: no compound .Root/.Trigger namespaces. */
export { CardRoot as Card, CardHeader, CardContent, CardFooter };
