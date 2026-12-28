import { useState, type MouseEvent, type ReactNode } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/cn';
import type { Drawer as MenuDrawer } from '../../components/ui/drawer';
import { sidebar } from '../../components/ui/sidebar.variants';

export interface SidebarNavItem {
  id: string;
  label: string;
  href?: string;
  icon?: ReactNode;
  active?: boolean;
  /** Runs before navigation. Call event.preventDefault() to route the link yourself. */
  onSelect?: (event: MouseEvent<HTMLElement>, item: SidebarNavItem) => void;
}

export interface SidebarGroup {
  group?: string;
  items: SidebarNavItem[];
}

export interface AppShellProps {
  /** Brand slot at the top of the rail. */
  header?: ReactNode;
  nav: SidebarGroup[];
  /** Accessible name for the rail and drawer navigation. Defaults to "Primary". */
  navLabel?: string;
  footer?: ReactNode;
  /** Title for the mobile top bar. */
  mobileTitle?: ReactNode;
  collapsible?: boolean;
  children: ReactNode;
  className?: string;
}

// The drawer is supplied by the entry, never imported here at runtime.
export function useShell(
  {
    header,
    nav,
    navLabel = 'Primary',
    footer,
    mobileTitle,
    collapsible = true,
    children,
    className,
  }: AppShellProps,
  Drawer: typeof MenuDrawer | null,
  [menuOpen, setMenuOpen]: [boolean, (open: boolean) => void],
  trigger?: Pick<
    ComponentPropsWithRef<'button'>,
    'ref' | 'aria-busy' | 'onFocus' | 'onPointerEnter'
  >,
  title: ReactNode = mobileTitle,
) {
  const slots = sidebar();
  const [collapsed, setCollapsed] = useState(false);

  function renderNav(compact: boolean, touch = false) {
    return (
      <nav aria-label={navLabel} className="flex flex-1 flex-col">
        {nav.map((section, index) => (
          <div key={section.group ?? index} className="flex flex-col gap-0.5">
            {section.group && !compact && (
              <p className={cn(slots.group(), 'm-0')}>{section.group}</p>
            )}
            {section.items.map((item) => {
              const Tag = item.href ? 'a' : 'button';
              return (
                <Tag
                  key={item.id}
                  href={item.href}
                  type={item.href ? undefined : 'button'}
                  aria-current={item.active ? 'page' : undefined}
                  title={compact ? item.label : undefined}
                  className={cn(
                    slots.item(),
                    compact && 'justify-center px-0',
                    touch && 'min-h-[var(--cy-target-min)]',
                  )}
                  onClick={(event) => {
                    item.onSelect?.(event, item);
                    if (touch) setMenuOpen(false);
                  }}
                >
                  <span aria-hidden={!compact} className={slots.icon()}>
                    {item.icon ?? item.label.charAt(0).toUpperCase()}
                  </span>
                  {!compact && <span className={slots.label()}>{item.label}</span>}
                </Tag>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  return (
    <div className={cn(slots.shell(), className)}>
      <aside className={cn(slots.rail(), collapsed && slots.railCollapsed())}>
        <div className={cn(slots.header(), collapsed && 'justify-center px-0')}>
          {!collapsed && header}
          {collapsible && (
            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={collapsed}
              className={slots.collapseButton()}
              onClick={() => setCollapsed((prev) => !prev)}
            >
              {collapsed ? '⇥' : '⇤'}
            </button>
          )}
        </div>
        {renderNav(collapsed)}
        {!collapsed && footer}
      </aside>
      <div className={slots.main()}>
        <div className={slots.mobileBar()}>
          <button
            type="button"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className={cn(
              slots.collapseButton(),
              'min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)]',
            )}
            onClick={() => setMenuOpen(true)}
            {...trigger}
          >
            {trigger?.['aria-busy'] ? '…' : '☰'}
          </button>
          {Drawer && (
            <Drawer
              side="left"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              title={mobileTitle ?? 'Navigation'}
            >
              {renderNav(false, true)}
              {footer}
            </Drawer>
          )}
          {title}
        </div>
        {children}
      </div>
    </div>
  );
}
