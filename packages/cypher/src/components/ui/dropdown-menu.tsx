import { Menu as BaseMenu } from '@base-ui/react/menu';
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { MenuEntries, type MenuEntry } from './menu-entries';
import { menu } from './menu.variants';

export interface DropdownMenuProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseMenu.Root>,
  'children'
> {
  /** The control that opens the menu; rendered as the real trigger element. */
  trigger: ReactNode;
  items: MenuEntry[];
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

/**
 * Data-driven action menu (flat API) over Base UI Menu. Items, group labels,
 * separators, submenus, checkbox and radio rows and keycap shortcuts all come
 * from one `items` model shared with ContextMenu and Menubar. The popup takes
 * the theme's popover elevation and eases up from the trigger on pointer opens;
 * keyboard reveals are instant. Roving focus, type-ahead, dismissal and ARIA
 * are Base UI's.
 * @summary Opens a list of actions from a trigger.
 */
export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(
  ({ trigger, items, side = 'bottom', align = 'start', className, ...props }, ref) => {
    const slots = menu();
    return (
      <BaseMenu.Root {...props}>
        {/* Render onto the caller's element so the real control carries the
            trigger role, aria-haspopup/expanded and handlers, not a
            display:contents wrapper. */}
        <BaseMenu.Trigger render={trigger as ReactElement} />
        <BaseMenu.Portal>
          <BaseMenu.Positioner side={side} align={align} sideOffset={6}>
            <BaseMenu.Popup ref={ref} className={cn(slots.popup(), className)}>
              <MenuEntries entries={items} />
            </BaseMenu.Popup>
          </BaseMenu.Positioner>
        </BaseMenu.Portal>
      </BaseMenu.Root>
    );
  },
);

DropdownMenu.displayName = 'DropdownMenu';
export type { MenuEntry };
