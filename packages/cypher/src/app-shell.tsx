import { createAppShell } from './entries/internal/menu';

export type { AppShellProps } from './entries/internal/shell';
export type { SidebarGroup, SidebarNavItem } from './entries/internal/shell';

/** @summary Defers the phone drawer until the menu is visible or activated. */
export const AppShell = createAppShell(() => import('./components/ui/drawer'));
