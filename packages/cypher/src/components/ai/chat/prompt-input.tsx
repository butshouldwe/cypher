import {
  forwardRef,
  useRef,
  type ComponentPropsWithoutRef,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface PromptAttachment {
  id: string;
  name: string;
  kind?: string;
}

export interface PromptInputProps extends Omit<ComponentPropsWithoutRef<'form'>, 'onSubmit'> {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder?: string;
  /** Streaming — swaps submit for a stop button. */
  busy?: boolean;
  onStop?: () => void;
  attachments?: PromptAttachment[];
  onAttach?: () => void;
  onRemoveAttachment?: (id: string) => void;
  /** Left-of-send slot: model picker, tools toggle, etc. */
  toolbar?: ReactNode;
  disabled?: boolean;
}

/*
 * The composer (Vercel AI-Elements PromptInput pattern, Cypher-voiced):
 * auto-growing textarea, Enter-to-send / Shift+Enter-newline, attachment
 * chips, a toolbar slot, and a submit that becomes a stop while streaming.
 */
export const PromptInput = forwardRef<HTMLTextAreaElement, PromptInputProps>(
  (
    {
      value,
      onValueChange,
      onSubmit,
      placeholder = 'Ask the ledger…',
      busy,
      onStop,
      attachments = [],
      onAttach,
      onRemoveAttachment,
      toolbar,
      disabled,
      className,
      ...props
    },
    ref,
  ) => {
    const areaRef = useRef<HTMLTextAreaElement | null>(null);
    const submit = (event?: FormEvent) => {
      event?.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || busy || disabled) return;
      onSubmit(trimmed);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submit();
      }
    };
    return (
      <form
        onSubmit={submit}
        className={cn(
          'flex flex-col gap-2 rounded-surface border border-line-strong bg-paper-raised px-3 pt-2.5 pb-2 shadow-card transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy focus-within:border-accent',
          className,
        )}
        {...props}
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-control bg-accent-soft px-2 py-0.5 cy-chip font-mono text-[0.66rem] text-accent"
              >
                {att.name}
                {onRemoveAttachment && (
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => onRemoveAttachment(att.id)}
                    className="cursor-pointer border-0 bg-transparent p-0 text-accent/70 hover:text-accent"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
        <textarea
          ref={(node) => {
            areaRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
            if (node) {
              node.style.height = 'auto';
              node.style.height = `${Math.min(node.scrollHeight, 180)}px`;
            }
          }}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          rows={1}
          aria-label="Message"
          disabled={disabled}
          className="w-full resize-none border-0 bg-transparent font-body text-[0.95rem] leading-[1.5] text-ink outline-none placeholder:text-ink-faint"
        />
        <div className="flex items-center gap-2">
          {onAttach && (
            <button
              type="button"
              aria-label="Attach"
              onClick={onAttach}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-transparent font-mono text-[0.85rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink"
            >
              +
            </button>
          )}
          {toolbar}
          <div className="ml-auto">
            {busy ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-transparent px-3 font-mono text-[0.64rem] font-medium tracking-[0.08em] text-ink-muted uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-flag hover:text-flag"
              >
                ▪ stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!value.trim() || disabled}
                aria-label="Send"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3.5 font-mono text-[0.64rem] font-medium tracking-[0.08em] text-on-accent uppercase transition-[transform,opacity] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none active:translate-y-px disabled:pointer-events-none disabled:opacity-40"
              >
                send ↵
              </button>
            )}
          </div>
        </div>
      </form>
    );
  },
);

PromptInput.displayName = 'PromptInput';
