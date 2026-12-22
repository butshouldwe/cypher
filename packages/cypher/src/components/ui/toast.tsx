import { Toast as BaseToast } from '@base-ui/react/toast';
import { type ReactNode } from 'react';
import { toast as toastVariants, type ToastVariants } from './toast.variants';

type Tone = NonNullable<ToastVariants['tone']>;

export interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  tone?: Tone;
  /** Optional action rendered as a mono chip. */
  actionLabel?: string;
  onAction?: () => void;
  /** Auto-dismiss in ms; defaults to the manager's timeout. */
  timeout?: number;
}

/**
 * One severity language, shared with Alert. Each tone pairs a plain word (the
 * assistive-tech signal, injected into the announced title) with a glyph whose
 * SHAPE differs per severity (the signal for a colour-blind reader), and a
 * priority that routes the announcement politely or urgently, so the toast
 * never rests on colour alone (WCAG 1.4.1). FLAG: this map is duplicated in
 * alert.tsx by design, since the two components cannot import one another
 * today. It wants a shared `severity` module (word + glyph + token + priority).
 */
const severity: Record<Tone, { word: string; priority: 'low' | 'high'; glyph: ReactNode }> = {
  info: {
    word: 'Note',
    priority: 'low',
    glyph: (
      <>
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 5.25h.01M8 7.75v3" />
      </>
    ),
  },
  success: {
    word: 'Success',
    priority: 'low',
    glyph: <path d="M3.25 8.5l3.25 3.25L12.75 4.75" />,
  },
  warning: {
    word: 'Warning',
    priority: 'high',
    glyph: (
      <>
        <path d="M8 2.5l5.9 10.75H2.1L8 2.5Z" />
        <path d="M8 6.75v3M8 11.75h.01" />
      </>
    ),
  },
  error: {
    word: 'Error',
    priority: 'high',
    glyph: (
      <>
        <path d="M5.4 2.3h5.2L14 5.7v5.2L10.6 14H5.4L2 10.6V5.7L5.4 2.3Z" />
        <path d="M8 5.4v3.4M8 11.3h.01" />
      </>
    ),
  },
};

/**
 * Imperative notifications (flat API): wrap the app in ToastProvider, then
 * `const { toast } = useToast()` anywhere below it. Slips arrive from the
 * bottom-right and settle on CSS transitions over Base UI's toast states.
 */
export function useToast() {
  const manager = BaseToast.useToastManager();
  return {
    toast: ({ title, description, tone = 'info', actionLabel, onAction, timeout }: ToastOptions) =>
      manager.add({
        // The severity word rides the announced title, sr-only so it stays off
        // the visible line but reaches both the polite and assertive live regions.
        title: (
          <>
            <span className="sr-only">{severity[tone].word}: </span>
            {title}
          </>
        ),
        description,
        type: tone,
        timeout,
        priority: severity[tone].priority,
        actionProps: actionLabel ? { children: actionLabel, onClick: onAction } : undefined,
      }),
    close: manager.close,
  };
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager();
  const slots = toastVariants();
  return (
    <BaseToast.Viewport className={slots.viewport()}>
      {toasts.map((item) => {
        const tone = (item.type as Tone) ?? 'info';
        const s = toastVariants({ tone });
        return (
          // Bottom-right anchor: a downward or rightward swipe (toward the edge) dismisses.
          <BaseToast.Root
            key={item.id}
            toast={item}
            swipeDirection={['down', 'right']}
            className={s.root()}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={s.mark()}
            >
              {severity[tone].glyph}
            </svg>
            <div className={slots.content()}>
              <BaseToast.Title className={slots.title()} />
              <BaseToast.Description className={slots.description()} />
              {item.actionProps && <BaseToast.Action className={slots.action()} />}
            </div>
            <BaseToast.Close aria-label="Dismiss" className={slots.close()}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[0.95rem]">
                <path
                  d="M4.5 4.5l7 7m0-7l-7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </BaseToast.Close>
          </BaseToast.Root>
        );
      })}
    </BaseToast.Viewport>
  );
}

export interface ToastProviderProps {
  children: ReactNode;
  /** Default auto-dismiss, ms. */
  timeout?: number;
}

/**
 * Mount once near the app root; hosts the viewport in a portal.
 * @summary Hosts transient notifications for the application.
 */
export function ToastProvider({ children, timeout = 5000 }: ToastProviderProps) {
  return (
    <BaseToast.Provider timeout={timeout}>
      {children}
      <BaseToast.Portal>
        <ToastList />
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}
