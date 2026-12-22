import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Menubar as BaseMenubar } from '@base-ui/react/menubar';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { MenuEntries, type MenuEntry } from './menu-entries';
import { menu } from './menu.variants';

export interface MenubarMenu {
  label: ReactNode;
  items: MenuEntry[];
}

export interface MenubarProps extends ComponentPropsWithoutRef<typeof BaseMenubar> {
  menus: MenubarMenu[];
}

/**
 * Application menu row (flat, data-driven) — reuses the shared MenuEntry
 * grammar; Base UI handles roving focus between menus.
 * @summary Groups application commands into a row of menus.
 */
export const Menubar = forwardRef<HTMLDivElement, MenubarProps>(
  ({ menus, className, ...props }, ref) => {
    const slots = menu();
    return (
      <BaseMenubar
        ref={ref}
        className={cn(
          'inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-surface border border-line bg-paper-raised p-1 shadow-card',
          className,
        )}
        {...props}
      >
        {menus.map((entry, index) => (
          <BaseMenu.Root key={index}>
            <BaseMenu.Trigger
              className={cn(
                'inline-flex min-h-[var(--cy-target-min)] cursor-pointer items-center rounded-control border border-transparent bg-transparent px-3',
                'font-mono text-[0.68rem] font-medium tracking-[0.08em] text-ink-muted uppercase',
                'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink',
                'data-[popup-open]:bg-accent-soft data-[popup-open]:text-ink',
              )}
            >
              {entry.label}
            </BaseMenu.Trigger>
            <BaseMenu.Portal>
              <BaseMenu.Positioner side="bottom" align="start" sideOffset={6}>
                <BaseMenu.Popup className={slots.popup()}>
                  <MenuEntries entries={entry.items} />
                </BaseMenu.Popup>
              </BaseMenu.Positioner>
            </BaseMenu.Portal>
          </BaseMenu.Root>
        ))}
      </BaseMenubar>
    );
  },
);

Menubar.displayName = 'Menubar';
