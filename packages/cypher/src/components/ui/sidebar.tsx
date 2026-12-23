import { useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Drawer } from './drawer';
import { sidebar } from './sidebar.variants';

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

function NavList({
  nav,
  navLabel,
  collapsed,
  touch,
  onNavigate,
}: {
  nav: SidebarGroup[];
  navLabel: string;
  collapsed?: boolean;
  /** Enforce 44px tap targets for the mobile drawer instance. */
  touch?: boolean;
  /** Fired after an item is chosen, so the mobile drawer can close itself. */
  onNavigate?: () => void;
}) {
  const slots = sidebar();
  return (
    <nav aria-label={navLabel} className="flex flex-1 flex-col">
      {nav.map((section, index) => (
        <div key={section.group ?? index} className="flex flex-col gap-0.5">
          {section.group && !collapsed && (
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
                title={collapsed ? item.label : undefined}
                className={cn(
                  slots.item(),
                  collapsed && 'justify-center px-0',
                  touch && 'min-h-[var(--cy-target-min)]',
                )}
                onClick={(event) => {
                  item.onSelect?.(event, item);
                  onNavigate?.();
                }}
              >
                <span aria-hidden={!collapsed} className={slots.icon()}>
                  {item.icon ?? item.label.charAt(0).toUpperCase()}
                </span>
                {!collapsed && <span className={slots.label()}>{item.label}</span>}
              </Tag>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/**
 * The operations-room chrome: sticky rail on desktop (collapsible to an
 * icon strip), drawer overlay on mobile. Theme-aware by construction.
 * @summary Combines responsive navigation with the main application workspace.
 */
export function AppShell({
  header,
  nav,
  navLabel = 'Primary',
  footer,
  mobileTitle,
  collapsible = true,
  children,
  className,
}: AppShellProps) {
  const slots = sidebar();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
        <NavList nav={nav} navLabel={navLabel} collapsed={collapsed} />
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
          >
            ☰
          </button>
          <Drawer
            side="left"
            open={menuOpen}
            onOpenChange={(next) => setMenuOpen(next)}
            title={mobileTitle ?? 'Navigation'}
            className="pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
          >
            <NavList nav={nav} navLabel={navLabel} touch onNavigate={() => setMenuOpen(false)} />
            {footer}
          </Drawer>
          {mobileTitle}
        </div>
        {children}
      </div>
    </div>
  );
}

AppShell.displayName = 'AppShell';
