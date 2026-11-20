import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface MessageAction {
  id: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  /** Toggle state (e.g. liked). */
  active?: boolean;
}

export interface ActionsProps extends ComponentPropsWithoutRef<'div'> {
  actions: MessageAction[];
  /** Convenience: a copy action that copies this text and confirms. */
  copyText?: string;
}

/*
 * The message action bar (Vercel AI-Elements Actions pattern): copy, retry,
 * like/dislike — the row that appears under an assistant turn.
 */
export const Actions = forwardRef<HTMLDivElement, ActionsProps>(
  ({ actions, copyText, className, ...props }, ref) => {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(copyText ?? '');
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        /* clipboard unavailable */
      }
    };
    return (
      <div ref={ref} className={cn('flex items-center gap-0.5', className)} {...props}>
        {copyText != null && (
          <button
            type="button"
            onClick={copy}
            aria-label="Copy"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-control border-0 bg-transparent px-2 font-mono text-[0.6rem] tracking-[0.06em] text-ink-faint uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink"
          >
            {copied ? '✓ copied' : '⧉ copy'}
          </button>
        )}
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={action.onClick}
            aria-label={action.label}
            aria-pressed={action.active}
            className={cn(
              'inline-flex size-7 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent font-mono text-[0.8rem] transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink',
              action.active ? 'text-accent' : 'text-ink-faint',
            )}
          >
            {action.icon}
          </button>
        ))}
      </div>
    );
  },
);

Actions.displayName = 'Actions';
