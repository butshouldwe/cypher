import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { toolbar } from './toolbar.variants';

export interface ToolbarProps extends ComponentPropsWithoutRef<typeof BaseToolbar.Root> {}

/**
 * The instrument strip — arrow-key navigable button row.
 * @summary Groups controls with arrow-key navigation.
 */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(({ className, ...props }, ref) => (
  <BaseToolbar.Root ref={ref} className={cn(toolbar().root(), className)} {...props} />
));

export interface ToolbarButtonProps extends ComponentPropsWithoutRef<typeof BaseToolbar.Button> {}

export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  ({ className, ...props }, ref) => (
    <BaseToolbar.Button ref={ref} className={cn(toolbar().button(), className)} {...props} />
  ),
);

export interface ToolbarGroupProps extends ComponentPropsWithoutRef<typeof BaseToolbar.Group> {}

export const ToolbarGroup = forwardRef<HTMLDivElement, ToolbarGroupProps>(
  ({ className, ...props }, ref) => (
    <BaseToolbar.Group ref={ref} className={cn(toolbar().group(), className)} {...props} />
  ),
);

export const ToolbarSeparator = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof BaseToolbar.Separator>
>(({ className, ...props }, ref) => (
  <BaseToolbar.Separator ref={ref} className={cn(toolbar().separator(), className)} {...props} />
));

Toolbar.displayName = 'Toolbar';
ToolbarButton.displayName = 'ToolbarButton';
ToolbarGroup.displayName = 'ToolbarGroup';
ToolbarSeparator.displayName = 'ToolbarSeparator';
