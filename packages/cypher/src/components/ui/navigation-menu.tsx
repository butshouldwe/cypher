import { NavigationMenu as BaseNav } from '@base-ui/react/navigation-menu';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { navigationMenu } from './navigation-menu.variants';

export interface NavigationMenuItem {
  label: ReactNode;
  /** Plain link item. */
  href?: string;
  /** Rich panel content, rendered in a positioned popup. */
  content?: ReactNode;
  /** Marks a link item as the current page (sets `aria-current="page"`). */
  active?: boolean;
  /** Dims the item and removes it from the tab order. */
  disabled?: boolean;
}

export interface NavigationMenuProps extends ComponentPropsWithoutRef<typeof BaseNav.Root> {
  items: NavigationMenuItem[];
}

/**
 * Site navigation row: link items and rich panels, one flat model.
 * @summary Combines site links and expandable navigation panels.
 */
export const NavigationMenu = forwardRef<HTMLElement, NavigationMenuProps>(
  ({ items, className, ...props }, ref) => {
    const slots = navigationMenu();
    return (
      <BaseNav.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        <BaseNav.List className={slots.list()}>
          {items.map((item, index) => (
            <BaseNav.Item key={index}>
              {item.content ? (
                <>
                  <BaseNav.Trigger disabled={item.disabled} className={slots.trigger()}>
                    {item.label}
                    <BaseNav.Icon className={slots.icon()}>▾</BaseNav.Icon>
                  </BaseNav.Trigger>
                  <BaseNav.Content>{item.content}</BaseNav.Content>
                </>
              ) : (
                <BaseNav.Link
                  href={item.disabled ? undefined : item.href}
                  active={item.active}
                  aria-disabled={item.disabled || undefined}
                  tabIndex={item.disabled ? -1 : undefined}
                  className={slots.trigger()}
                >
                  {item.label}
                </BaseNav.Link>
              )}
            </BaseNav.Item>
          ))}
        </BaseNav.List>
        <BaseNav.Portal>
          <BaseNav.Positioner sideOffset={8} className={slots.positioner()}>
            <BaseNav.Popup className={slots.popup()}>
              <BaseNav.Viewport />
            </BaseNav.Popup>
          </BaseNav.Positioner>
        </BaseNav.Portal>
      </BaseNav.Root>
    );
  },
);

NavigationMenu.displayName = 'NavigationMenu';
