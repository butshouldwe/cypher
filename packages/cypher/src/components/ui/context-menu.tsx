import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { MenuEntries, type MenuEntry } from './menu-entries';
import { menu } from './menu.variants';

export interface ContextMenuProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseContextMenu.Root>,
  'children'
> {
  /** The right-clickable surface. */
  children: ReactNode;
  items: MenuEntry[];
  className?: string;
}

/**
 * Right-click surface with the shared menu grammar.
 * @summary Offers actions for the item the user right-clicked.
 */
export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(
  ({ children, items, className, ...props }, ref) => {
    const slots = menu();
    return (
      <BaseContextMenu.Root {...props}>
        {/* select-none stops iOS long-press from starting a text selection
            instead of opening the menu; Base UI already sets touch-callout. */}
        <BaseContextMenu.Trigger render={<div className="contents select-none" />}>
          {children}
        </BaseContextMenu.Trigger>
        <BaseContextMenu.Portal>
          <BaseContextMenu.Positioner>
            <BaseContextMenu.Popup ref={ref} className={cn(slots.popup(), className)}>
              <MenuEntries entries={items} />
            </BaseContextMenu.Popup>
          </BaseContextMenu.Positioner>
        </BaseContextMenu.Portal>
      </BaseContextMenu.Root>
    );
  },
);

ContextMenu.displayName = 'ContextMenu';
