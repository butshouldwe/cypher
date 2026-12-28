import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useShell, type AppShellProps } from './shell';

type DrawerModule = typeof import('../../components/ui/drawer');

export function createAppShell(importDrawer: () => Promise<DrawerModule>) {
  let request: Promise<DrawerModule | undefined> | undefined;

  function loadDrawer() {
    request ??= importDrawer().catch(() => {
      request = undefined;
      return undefined;
    });
    return request;
  }

  function preloadDrawer() {
    void loadDrawer();
  }

  function AppShell(props: AppShellProps) {
    const [Drawer, setDrawer] = useState<DrawerModule['Drawer'] | null>(null);
    const [menu, setMenu] = useState<'closed' | 'loading' | 'open' | 'failed'>('closed');
    const toggle = useRef<HTMLButtonElement>(null);

    useEffect(() => {
      const button = toggle.current;
      if (!button || typeof ResizeObserver === 'undefined') return undefined;

      // Follow the actual CSS breakpoint, including a consumer's custom lg.
      let cancelIdle: (() => void) | undefined;
      function warm() {
        if (button?.getClientRects().length) preloadDrawer();
      }
      const observer = new ResizeObserver(([entry]) => {
        cancelIdle?.();
        if (!entry?.contentRect.width) {
          setMenu('closed');
          return;
        }
        if (typeof window.requestIdleCallback !== 'undefined') {
          const id = window.requestIdleCallback(warm);
          cancelIdle = () => window.cancelIdleCallback(id);
        } else {
          const id = window.setTimeout(warm, 100);
          cancelIdle = () => window.clearTimeout(id);
        }
      });
      observer.observe(button);
      return () => {
        cancelIdle?.();
        observer.disconnect();
      };
    }, []);

    useEffect(() => {
      if (menu !== 'loading') return undefined;
      const url = window.location.href;
      let cancelled = false;
      function cancel() {
        cancelled = true;
        setMenu('closed');
      }
      window.navigation?.addEventListener('currententrychange', cancel);
      window.addEventListener('popstate', cancel);
      window.addEventListener('hashchange', cancel);
      void loadDrawer().then((module) => {
        const bar = toggle.current?.parentElement;
        if (cancelled || !bar) return;
        if (window.location.href !== url || getComputedStyle(bar).display === 'none') {
          cancel();
          return;
        }
        if (!module) {
          setMenu('failed');
          return;
        }
        // Mount closed so Base UI can animate the first slide.
        flushSync(() => setDrawer(() => module.Drawer));
        setMenu('open');
      });
      return () => {
        cancelled = true;
        window.navigation?.removeEventListener('currententrychange', cancel);
        window.removeEventListener('popstate', cancel);
        window.removeEventListener('hashchange', cancel);
      };
    }, [menu]);

    function setOpen(open: boolean) {
      if (!open) setMenu('closed');
      else setMenu(Drawer ? 'open' : 'loading');
    }

    const trigger = {
      ref: toggle,
      'aria-busy': menu === 'loading',
      onFocus: preloadDrawer,
      onPointerEnter: preloadDrawer,
    };
    const feedback =
      menu === 'loading' ? (
        <output>Opening menu…</output>
      ) : menu === 'failed' ? (
        <span role="alert" className="text-sm text-ink">
          Menu didn’t open. Press the menu button to try again.
        </span>
      ) : null;
    // A stateful title must not remount while the download is pending.
    const title = (
      <>
        <div className={feedback ? 'hidden' : 'contents'}>{props.mobileTitle}</div>
        {feedback}
      </>
    );
    return useShell(props, Drawer, [menu === 'open', setOpen], trigger, title);
  }

  AppShell.displayName = 'AppShell';
  return AppShell;
}
