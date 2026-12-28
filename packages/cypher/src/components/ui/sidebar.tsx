import { useState } from 'react';
import { useShell, type AppShellProps } from '@/entries/internal/shell';
import { Drawer } from './drawer';

export type { AppShellProps } from '@/entries/internal/shell';
export type { SidebarGroup, SidebarNavItem } from '@/entries/internal/shell';

/**
 * The operations-room chrome: sticky rail on desktop (collapsible to an
 * icon strip), drawer overlay on mobile. Theme-aware by construction.
 * @summary Combines responsive navigation with the main application workspace.
 */
export function AppShell(props: AppShellProps) {
  return useShell(props, Drawer, useState(false));
}

AppShell.displayName = 'AppShell';
