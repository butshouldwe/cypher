import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { drawer, type DrawerVariants } from './drawer.variants';

export interface DrawerProps
  extends
    Omit<ComponentPropsWithoutRef<typeof BaseDrawer.Root>, 'children' | 'title'>,
    DrawerVariants {
  /** The element that opens the drawer (rendered as the trigger). */
  trigger?: ReactNode;
  title: ReactNode;
  /** Supporting line under the title; wires the panel's aria-describedby. */
  description?: ReactNode;
  /** Pinned footer actions. Wrap a button in DrawerClose to dismiss on click. */
  footer?: ReactNode;
  /** Render the header close control (>=44px tap target). Defaults to true. */
  showClose?: boolean;
  children?: ReactNode;
  className?: string;
}

/** The off-screen edge each side dismisses toward when swiped. */
const swipeDirectionBySide = { right: 'right', left: 'left', bottom: 'down', top: 'up' } as const;

/**
 * Directional overlay panel (flat API over Base UI Drawer). The scrim darkens
 * the page in the theme's ink; the sheet slides from any edge on the theme
 * easing and can be swiped back off its own edge to dismiss. A pinned header
 * and footer bracket a body that scrolls on its own, every exposed edge holds
 * the safe-area clear, and reduced motion snaps it flat. Focus trapping,
 * restore, ARIA and dismissal are Base UI's.
 * @summary Slides a panel into view from a chosen edge of the screen.
 */
export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(
  (
    { trigger, title, description, footer, side, showClose = true, className, children, ...props },
    ref,
  ) => {
    const resolvedSide = side ?? 'right';
    const slots = drawer({ side: resolvedSide });
    return (
      <BaseDrawer.Root swipeDirection={swipeDirectionBySide[resolvedSide]} {...props}>
        {/* Render onto the caller's element so the real trigger carries the
            role, ARIA and handlers, not a display:contents wrapper. */}
        {trigger && <BaseDrawer.Trigger render={trigger as ReactElement} />}
        <BaseDrawer.Portal>
          <BaseDrawer.Backdrop className={slots.backdrop()} />
          {/* Viewport is rendered as display:contents, so the popup keeps its
              own fixed positioning while the Viewport context re-enables
              swipe-to-dismiss and touch scroll-locking; Base UI disables both
              when it is omitted. */}
          <BaseDrawer.Viewport className="contents">
            <BaseDrawer.Popup ref={ref} className={cn(slots.popup(), className)}>
              <div className={slots.header()}>
                <div className={slots.heading()}>
                  <BaseDrawer.Title className={cn(slots.title(), 'm-0')}>{title}</BaseDrawer.Title>
                  {description && (
                    <BaseDrawer.Description className={cn(slots.description(), 'm-0')}>
                      {description}
                    </BaseDrawer.Description>
                  )}
                </div>
                {showClose && <BaseDrawer.Close className={slots.close()}>close</BaseDrawer.Close>}
              </div>
              {/* A focusable, named GROUP, not a `region` landmark: tabIndex lets
                  a keyboard user scroll the overflow body, and the label names it
                  on focus. `region` would mint a page landmark per open drawer. */}
              <div
                className={slots.body()}
                role="group"
                aria-label={typeof title === 'string' ? title : 'Content'}
                tabIndex={0}
              >
                {children}
              </div>
              {footer && <div className={slots.footer()}>{footer}</div>}
            </BaseDrawer.Popup>
          </BaseDrawer.Viewport>
        </BaseDrawer.Portal>
      </BaseDrawer.Root>
    );
  },
);

/** Wrap a footer button to make it dismiss the drawer. */
export const DrawerClose = BaseDrawer.Close;
export type DrawerCloseProps = BaseDrawer.Close.Props;

Drawer.displayName = 'Drawer';
